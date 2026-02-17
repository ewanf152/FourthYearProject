require('dotenv').config({ path: __dirname + '/../.env' });
const express = require('express');
const { ConfidentialClientApplication } = require('@azure/msal-node');
const db = require('../db'); 
const msalConfig = require('../msal.config');
const router = express.Router();

const cca = new ConfidentialClientApplication(msalConfig);

// Extract User Info from Microsoft Graph Response
function extractUserInfo(userData) {
    const userID = userData.id;
    const fullName = userData.displayName || "";
    const name = fullName.replace(/\s*\(.*?\)\s*$/, "").trim();
    const email = userData.userPrincipalName || userData.mail || "";
    const username = email.split('@')[0].toLowerCase().replace(/\s+/g, "");

    let role = "Unknown"; // Default role

    if (userData.jobTitle) {
        // Lecturers: Use jobTitle as role
        role = userData.jobTitle;
    } else {
        // Students: Extract role from displayName if present
        const roleMatch = fullName.match(/\((.*?)\)/);
        role = roleMatch ? roleMatch[1] : "Student"; 
    }

    return { userID, username, name, role, email }; 
}


// Step 1: Redirect to Microsoft Login
router.get('/login', async (req, res) => {
    console.log('Received request to /auth/login');

    const authUrlParams = {
        scopes: ['openid', 'profile', 'User.Read', 'email'],
        redirectUri: msalConfig.auth.redirectUri,
    };

    try {
        const authUrl = await cca.getAuthCodeUrl(authUrlParams);
        console.log(' Redirecting to Microsoft login:', authUrl);
        res.redirect(authUrl);
    } catch (error) {
        console.error(' Error generating Microsoft login URL:', error);
        res.status(500).send('Error generating login URL: ' + error.message);
    }
});

// Step 2: Handle Microsoft authentication callback
router.get('/callback', async (req, res) => {
    console.log("🔍 DEBUG: /callback route triggered!");

    if (!req.query.code) {
        console.error(" Missing authentication code in /callback");
        return res.status(400).send('Missing authentication code');
    }

    const tokenRequest = {
        code: req.query.code,
        scopes: ['openid', 'profile', 'User.Read'],
        redirectUri: msalConfig.auth.redirectUri,
    };

    try {
        console.log(" Fetching access token from Microsoft...");
        const tokenResponse = await cca.acquireTokenByCode(tokenRequest);
        if (!tokenResponse || !tokenResponse.accessToken) {
            throw new Error('Token response is missing accessToken');
        }

        const accessToken = tokenResponse.accessToken;
        console.log("Successfully retrieved access token!");

        // Fetch user details from Microsoft Graph API
        const graphResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (!graphResponse.ok) {
            throw new Error(`Failed to fetch user data: ${graphResponse.statusText}`);
        }

        const userData = await graphResponse.json();
        console.log(' User Data from Graph API:', userData);

        // Extract user info
        let { userID, username, name, role, yearGroup } = extractUserInfo(userData);

        console.log(`🔍 Checking if user ${username} exists in the database...`);
        const [existingUser] = await db.query('SELECT * FROM USERS WHERE UserID = ?', [String(userID)]); 

        console.log(`🔎 Database response:`, existingUser);

        if (existingUser.length > 0) {
            console.log(`User ${username} already exists. Logging in.`);

            // Store Token in HTTP-only Cookie
            res.cookie('auth_token', accessToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'Lax',
                path: '/',
                maxAge: 60 * 60 * 1000
            });

            return res.redirect('https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/');
        }

        console.log("New user detected! Redirecting to the appropriate onboarding page...");

        // Store `tempUser` in a cookie for onboarding
        res.cookie('auth_temp_user', JSON.stringify({ userID, username, name, role, yearGroup, accessToken }), {
            httpOnly: true,
            secure: true,
            sameSite: 'Lax',
            path: '/',
            maxAge: 15 * 60 * 1000 // 15-minute expiration
        });

        // Redirect to different onboarding pages based on role
        if (role === "Student") {
            return res.redirect('https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/onboarding-student');
        } else {
            return res.redirect('https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/onboarding-lecturer');
        }

    } catch (error) {
        console.error(' Error processing user data:', error.message);
        return res.status(500).json({ error: 'Error processing user data', details: error.message });
    }
});




// Step 3: Check if user is authenticated
router.get('/status', (req, res) => {
    console.log(' Checking authentication...');
    const token = req.cookies.auth_token;

    if (token) {
        console.log(" User is authenticated.");
        res.json({ authenticated: true });
    } else {
        console.log(" No auth token found.");
        res.json({ authenticated: false });
    }
});

router.get('/logout', (req, res) => {
    console.log(' Logging out user...');

    // Destroy session if applicable
    if (req.session) {
        req.session.destroy(err => {
            if (err) {
                console.error(" Error destroying session:", err);
                return res.status(500).json({ message: "Error logging out" });
            }
        });
    }

    // Clear authentication cookie
    res.clearCookie('auth_token', {
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
        path: '/'
    });

    console.log(' User logged out successfully.');
    res.json({ message: "User logged out successfully" });
});



// Step 5: Onboarding (New Users Only)
router.post('/onboarding', async (req, res) => {
    console.log(" Received onboarding request:", req.body);

    // Read `auth_temp_user` from cookie
    const tempUser = req.cookies.auth_temp_user ? JSON.parse(req.cookies.auth_temp_user) : null;

    if (!tempUser) {
        console.error(" No tempUser cookie found. User may have been logged out.");
        return res.status(401).json({ error: "Session expired. Please log in again." });
    }

    let { userID, username, name, role, accessToken } = tempUser; 
    const { selectedClasses, yearGroup } = req.body; 

    if (yearGroup === null || yearGroup === undefined || !Array.isArray(selectedClasses) || selectedClasses.length === 0) {
        return res.status(400).json({ 
            error: "Year group and classes are required.",
            debug: { role, yearGroup, selectedClasses }  
        });
    }

    try {
        const userRole = req.body.role || role; 

        await db.query(
            'INSERT INTO USERS (UserID, Username, Name, YearGroup, Role) VALUES (?, ?, ?, ?, ?)',
            [userID, username, name, yearGroup, userRole]  
        );

        // Store classes in USER_CLASSES table
        const classQueries = selectedClasses.map(classID =>
            db.query('INSERT INTO USER_CLASSES (UserID, ClassID) VALUES (?, ?)', [userID, classID])
        );
        await Promise.all(classQueries);

        console.log(` User ${username} onboarded successfully as ${role} (YearGroup: ${yearGroup})`);

        // Store Token in HTTP-only Cookie
        res.cookie('auth_token', accessToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'Lax',
            path: '/',
            maxAge: 60 * 60 * 1000
        });

        // Delete the temporary user cookie
        res.clearCookie('auth_temp_user');

        return res.json({ success: true, message: "Onboarding complete. Redirecting..." });
    } catch (error) {
        console.error(' Error storing user data:', error.message);
        return res.status(500).json({ error: 'Error storing user data', details: error.message });
    }
});


router.get('/me', async (req, res) => {
    const token = req.cookies.auth_token;

    if (!token) {
        return res.status(401).json({ error: 'User not authenticated' });
    }
   
    try {
        console.log(" Fetching user details using token...");
        const graphResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!graphResponse.ok) {
            throw new Error(`Failed to fetch user data: ${graphResponse.statusText}`);
        }

        const userData = await graphResponse.json();
        console.log(' User Data from Graph API:', userData);

        // Extract user details (but remove role as it comes from the DB)
        const { userID, username, name, yearGroup } = extractUserInfo(userData);

        // Fetch the role from your database
        console.log(` Fetching role for user: ${userID}`);
        const [dbUser] = await db.query(
            "SELECT Role FROM USERS WHERE UserID = ?", [userID]
        );

        if (dbUser.length === 0) {
            console.warn(`⚠️ User ID ${userID} not found in database. Returning default role.`);
            return res.status(404).json({ error: "User not found in database" });
        }

        const role = dbUser[0].Role; 
        console.log(`Fetched Role from DB: ${role}`);

        // Send the updated response
        res.json({ userID, username, name, role, yearGroup });

    } catch (error) {
        console.error(' Error fetching user data:', error.message);
        res.status(500).json({ error: 'Error fetching user details', details: error.message });
    }
});


module.exports = router;
