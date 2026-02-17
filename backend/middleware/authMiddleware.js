const jwt = require('jsonwebtoken'); 
const { ConfidentialClientApplication } = require('@azure/msal-node');
const msalConfig = require('../msal.config');

const cca = new ConfidentialClientApplication(msalConfig);

async function authenticateToken(req, res, next) {
    const token = req.cookies.auth_token; 

    if (!token) {
        console.log(" No authentication token provided.");
        return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    try {
        // Verify the token
        const decodedToken = jwt.decode(token, { complete: true });

        if (!decodedToken) {
            throw new Error("Invalid token format");
        }

        // Extract the `oid` (UserID) from the token claims
        const userID = decodedToken.payload.oid; 
        if (!userID) {
            throw new Error("User ID (oid) not found in token");
        }

        console.log("Token validated for UserID:", userID);

        // Store user info in request
        req.user = { userID };

        next(); 
    } catch (error) {
        console.error("Token validation failed:", error.message);
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}

module.exports = authenticateToken;
