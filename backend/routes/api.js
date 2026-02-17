const express = require('express');
const db = require('../db'); 
const router = express.Router();
const crypto = require('crypto');

// Create a new poll
router.post('/polls', async (req, res) => {
    console.log(' Received Poll Data:', JSON.stringify(req.body, null, 2));

    const {
        title,
        description,
        startDate,
        startTime,
        endDate,
        endTime,
        class: selectedClasses, 
        displayType,
        optionArray,
        UserID,
        AllYears
    } = req.body;

    // Validate Required Fields
    if (!title || !startDate || !startTime || !endDate || !endTime || !UserID || !optionArray || optionArray.length < 2 || !displayType) {
        return res.status(400).json({ error: 'Missing required fields or poll must have at least two options' });
    }

    try {
        // Insert Poll into Database with `AllYears`
        const pollQuery = `
            INSERT INTO POLL (Title, Description, UserID, OpenDate, StartTime, CloseDate, CloseTime, AllYears, ResultsType)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        const formattedStartTime = `${startTime}:00`;
        const formattedEndTime = `${endTime}:00`;
        const pollValues = [title, description, UserID, startDate, formattedStartTime, endDate, formattedEndTime, AllYears, displayType];

        const [pollResult] = await db.query(pollQuery, pollValues);
        const pollId = pollResult.insertId;
        console.log(" Poll inserted successfully with ID:", pollId);

        // Assign Classes Only If "All Years" is NOT Selected
        if (!AllYears && Array.isArray(selectedClasses) && selectedClasses.length > 0) {
            const classQueries = selectedClasses.map(classId =>
                db.query('INSERT INTO POLL_CLASSES (PollID, ClassID) VALUES (?, ?)', [pollId, classId])
            );
            await Promise.all(classQueries);
            console.log(" Assigned classes to poll:", selectedClasses);
        } else {
            console.log("⚠️ 'All Years' selected. No specific classes assigned.");
        }

        // Insert Poll Options
        const optionQueries = optionArray
            .filter(option => option.optionText && option.optionText.trim() !== '')
            .map(option => db.query('INSERT INTO POLL_OPTIONS (PollID, OptionText) VALUES (?, ?)', [pollId, option.optionText]));

        await Promise.all(optionQueries);
        console.log(" All poll options inserted successfully.");

        res.status(201).json({ message: 'Poll created successfully', pollId });

    } catch (err) {
        console.error(' Database error:', err);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    }
});



// Get all polls
router.get('/getPolls', async (req, res) => {
    try {
        console.log(" Fetching all polls with class assignments...");
        const [polls] = await db.query(`
            SELECT 
              p.PollID,
              p.Title,
              p.Description,
              p.UserID,
              DATE_FORMAT(p.OpenDate, '%Y-%m-%d') AS OpenDate,
              p.StartTime,
              DATE_FORMAT(p.CloseDate, '%Y-%m-%d') AS CloseDate,
              p.CloseTime,
              p.AllYears,
              p.ResultsType,
              u.Name AS CreatedByName,
              COALESCE(GROUP_CONCAT(pc.ClassID ORDER BY pc.ClassID SEPARATOR ','), '') AS AssignedClasses
            FROM POLL p
            JOIN USERS u ON p.UserID = u.UserID
            LEFT JOIN POLL_CLASSES pc ON p.PollID = pc.PollID
            GROUP BY p.PollID
            ORDER BY p.OpenDate DESC
        `);

        console.log(" Polls fetched:", polls);
        res.json(polls);
    } catch (err) {
        console.error(' Database error:', err.message);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// Get a specific poll
router.get('/poll/:pollId', async (req, res) => {
    const { pollId } = req.params;
    
    try {
        const [poll] = await db.query(`
            SELECT 
                p.PollID,
                p.Title,
                p.Description,
                p.UserID,
                DATE_FORMAT(p.OpenDate, '%Y-%m-%d') AS OpenDate,
                p.StartTime,
                DATE_FORMAT(p.CloseDate, '%Y-%m-%d') AS CloseDate,
                p.CloseTime,
                p.AllYears,
                p.ResultsType,
                COALESCE(GROUP_CONCAT(pc.ClassID ORDER BY pc.ClassID SEPARATOR ','), '') AS AssignedClasses
                FROM POLL p
            LEFT JOIN POLL_CLASSES pc ON p.PollID = pc.PollID
            WHERE p.PollID = ?
            GROUP BY p.PollID
        `, [pollId]);

        if (poll.length === 0) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        // Convert AllYears to boolean (true/false)
        poll[0].AllYears = poll[0].AllYears === 1 ? true : false;

        res.json(poll[0]);
    } catch (err) {
        console.error('Error fetching poll:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get poll options
router.get('/getPollOptions/:pollId', async (req, res) => {
    const { pollId } = req.params;

    try {
        console.log(` Fetching vote counts for PollID: ${pollId}`);
        
        // Count votes from VOTES table instead of using VoteCount in POLL_OPTIONS
        const [options] = await db.query(`
            SELECT 
                po.OptionID, 
                po.OptionText, 
                COUNT(v.VoteID) AS VoteCount
            FROM POLL_OPTIONS po
            LEFT JOIN VOTES v ON po.OptionID = v.OptionID
            WHERE po.PollID = ?
            GROUP BY po.OptionID, po.OptionText
            ORDER BY VoteCount DESC;
        `, [pollId]);

        if (options.length === 0) {
            return res.status(404).json({ error: 'No options found for this poll' });
        }

        res.json(options);
    } catch (err) {
        console.error(' Database error in GET /getPollOptions/:pollId:', err.message);
        res.status(500).json({ error: 'Internal server error' });
    }
});




// Submit an anonymous vote
router.post('/vote', async (req, res) => {
    const { pollId, optionId, userID } = req.body;

    if (!pollId || !optionId || !userID) {
        return res.status(400).json({ error: "Missing pollId, optionId, or userID" });
    }

    // 🔒 Generate a hashed token based on UserID and PollID
    const rawToken = `${userID}-${pollId}`;
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    console.log(` Checking if hashed token ${hashedToken} has already voted in poll ${pollId}`);

    // Check if the user has already voted
    const [existingVote] = await db.query(
        'SELECT 1 FROM VOTES WHERE PollID = ? AND HashedToken = ? LIMIT 1',
        [pollId, hashedToken]
    );

    if (existingVote.length > 0) {
        console.warn("⚠️ User has already voted in this poll!");
        return res.status(403).json({ error: "You have already voted in this poll" });
    }

    // Insert the vote
    await db.query(
        'INSERT INTO VOTES (PollID, HashedToken, OptionID) VALUES (?, ?, ?)',
        [pollId, hashedToken, optionId]
    );

    console.log(` Vote recorded successfully for UserID: ${userID}, PollID: ${pollId}`);
    res.json({ message: "Vote submitted successfully" });
});


router.put('/poll/:pollId', async (req, res) => {
    const { pollId } = req.params;
    const { title, description, startDate, startTime, endDate, endTime, displayType, class: targetClass, optionArray, AllYears } = req.body;

    try {
        // Convert `AllYears` to 0 or 1
        const allYearsValue = (AllYears === true || AllYears === 1) ? 1 : 0;

        console.log(`Debugging: AllYears Received: ${AllYears} | Converted: ${allYearsValue}`);
        console.log(`Debugging: Received Classes: ${JSON.stringify(targetClass)}`);

        // Format time correctly
        const formatTime = (time) => {
            if (!time) return null; 
            const parts = time.split(':');
            return parts.length === 2 ? `${time}:00` : time; 
        };

        const formattedStartTime = formatTime(startTime);
        const formattedEndTime = formatTime(endTime);
        
        // Update poll details (AllYears + ResultsType)
        const updatePollQuery = `
            UPDATE POLL 
            SET Title = ?, Description = ?, OpenDate = ?, StartTime = ?, CloseDate = ?, CloseTime = ?, 
                AllYears = ?, ResultsType = ?
            WHERE PollID = ?`;

        await db.query(updatePollQuery, [
            title, description, startDate, formattedStartTime, endDate, formattedEndTime, allYearsValue, displayType, pollId
        ]);

        console.log(` Poll ${pollId} updated successfully`);

        // DELETE existing class assignments for this poll
        await db.query('DELETE FROM POLL_CLASSES WHERE PollID = ?', [pollId]);

        // If "All Years" is FALSE, update selected classes
        if (!allYearsValue && Array.isArray(targetClass) && targetClass.length > 0) {
            for (const classId of targetClass) {
                await db.query('INSERT INTO POLL_CLASSES (PollID, ClassID) VALUES (?, ?)', [pollId, classId]);
            }
            console.log(` Updated poll classes for PollID ${pollId}:`, targetClass);
        } else {
            console.log(`⚠️ 'AllYears' enabled, skipping class updates.`);
        }

        // Fetch existing options for this poll
        const [existingOptions] = await db.query('SELECT OptionID, OptionText FROM POLL_OPTIONS WHERE PollID = ?', [pollId]);

        // Remove options that were deleted
        const updatedOptionTexts = optionArray.map(option => option.optionText);
        const optionsToDelete = existingOptions.filter(option => !updatedOptionTexts.includes(option.OptionText));

        if (optionsToDelete.length > 0) {
            const optionIdsToDelete = optionsToDelete.map(option => option.OptionID);
            await db.query('DELETE FROM VOTES WHERE OptionID IN (?)', [optionIdsToDelete]);
            await db.query('DELETE FROM POLL_OPTIONS WHERE OptionID IN (?)', [optionIdsToDelete]);
            console.log(` Deleted poll options:`, optionIdsToDelete);
        }

        // Insert new options that don't exist
        for (const option of optionArray) {
            const existingOption = existingOptions.find(opt => opt.OptionText === option.optionText);
            if (!existingOption) {
                await db.query('INSERT INTO POLL_OPTIONS (PollID, OptionText) VALUES (?, ?)', [pollId, option.optionText]);
                console.log(` Inserted new option: ${option.optionText}`);
            }
        }

        res.json({ message: 'Poll updated successfully' });

    } catch (err) {
        console.error(' Error updating poll:', err.message, err.stack);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    }
});

//  Check if a user has already voted in a poll
router.get('/hasVoted/:pollId/:userID', async (req, res) => {
    const { pollId, userID } = req.params;

    if (!pollId || !userID) {
        return res.status(400).json({ error: "Missing pollId or userID" });
    }

    try {
        //  Generate the same hashed token used for voting
        const rawToken = `${userID}-${pollId}`;
        const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

        console.log(` Checking if UserID ${userID} has voted in Poll ${pollId}...`);

        //  Query the database to check if the user has voted
        const [existingVote] = await db.query(
            'SELECT 1 FROM VOTES WHERE PollID = ? AND HashedToken = ? LIMIT 1',
            [pollId, hashedToken]
        );

        if (existingVote.length > 0) {
            console.warn(`⚠️ User ${userID} has already voted in poll ${pollId}`);
            return res.json({ hasVoted: true });
        }

        console.log(` User ${userID} has NOT voted in poll ${pollId}`);
        res.json({ hasVoted: false });

    } catch (err) {
        console.error(" Error checking vote status:", err.message);
        res.status(500).json({ error: "Internal server error", details: err.message });
    }
});




router.get('/classes', async (req, res) => {
    try {
        console.log(" Fetching all classes...");
        const [classes] = await db.query(`
            SELECT ClassID, Year, Class_name FROM CLASSES
            ORDER BY Year ASC, Class_name ASC
        `);
        res.json(classes);
    } catch (err) {
        console.error(' Database error in GET /classes:', err.message);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get classes assigned to a poll
router.get('/getPollClasses/:pollId', async (req, res) => {
    const { pollId } = req.params;

    try {
        const [classes] = await db.query(
            'SELECT ClassID FROM POLL_CLASSES WHERE PollID = ?', [pollId]
        );

        // Convert array of numbers to array of objects
        const formattedClasses = classes.map(c => ({ ClassID: c.ClassID }));

        console.log(` Fetched Classes for Poll ID ${pollId}:`, formattedClasses);
        res.json(formattedClasses); 
    } catch (err) {
        console.error(' Error fetching poll classes:', err.message, err.stack);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    }
});


// Delete poll
router.delete('/polls/:pollId', async (req, res) => {
    const { pollId } = req.params;

    if (!pollId) {
        return res.status(400).json({ error: 'Poll ID is required' });
    }

    try {
        console.log(` Attempting to delete poll with ID: ${pollId}`);

        // Step 1: Delete votes linked to poll options
        await db.query(`
            DELETE V FROM VOTES V
            INNER JOIN POLL_OPTIONS PO ON V.OptionID = PO.OptionID
            WHERE PO.PollID = ?`, [pollId]);
        console.log(" Votes deleted successfully.");

        // Step 2: Delete poll options
        await db.query('DELETE FROM POLL_OPTIONS WHERE PollID = ?', [pollId]);
        console.log(" Poll options deleted successfully.");

        // Step 3: Delete poll-class relationships
        await db.query('DELETE FROM POLL_CLASSES WHERE PollID = ?', [pollId]);
        console.log(" Poll classes deleted successfully.");

        // Step 4: Finally, delete the poll itself
        const [result] = await db.query('DELETE FROM POLL WHERE PollID = ?', [pollId]);

        if (result.affectedRows > 0) {
            console.log(" Poll deleted successfully.");
            res.json({ message: 'Poll deleted successfully' });
        } else {
            console.warn("⚠️ No poll found with the given ID.");
            res.status(404).json({ error: 'Poll not found' });
        }

    } catch (err) {
        console.error(' Error deleting poll:', err.message);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    }
});



router.get('/user-classes/:userID', async (req, res) => {
    const { userID } = req.params;
    if (!userID) {
        console.warn("⚠️ No userID provided in request.");
        return res.status(400).json({ error: "User ID is required" });
    }

    try {
        console.log(` Fetching classes for user: ${userID}`);

        const [classes] = await db.query(
            "SELECT ClassID FROM USER_CLASSES WHERE UserID = ?", [userID]
        );

        const classIDs = classes.map(c => c.ClassID);
        console.log(` Classes fetched for user ${userID}:`, classIDs);

        res.json(classIDs);
    } catch (error) {
        console.error(" Error fetching user classes:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});




module.exports = router;