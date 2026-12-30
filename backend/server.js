const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const pool = require("./config/database");

const app = express();

// Security middleware
app.use(helmet());

// Limit repeated requests to prevent abuse
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Check JWT configuration
if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from backend .env file.");
}

// Middleware
app.use(cors());
app.use(express.json());

// Allowed device types
const allowedDeviceTypes = [
    "Laptop",
    "Desktop",
    "Mobile",
    "Tablet",
    "Other"
];

// Validate device ID
const isValidId = (id) => /^\d+$/.test(id) && Number(id) > 0;


// ==================================================
// AUTHENTICATION MIDDLEWARE
// ==================================================

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please log in."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please log in again."
        });
    }
};


// ==================================================
// TEST ROUTE
// ==================================================

app.get("/", (req, res) => {
    res.status(200).send("Device Tracker API is running!");
});


// ==================================================
// 1. ADMIN LOGIN
// ==================================================

app.post("/api/auth/login", loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash, role
             FROM users
             WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
});


// ==================================================
// 2. GET LOGGED-IN ADMIN DETAILS
// ==================================================

app.get("/api/auth/me", authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
});


// ==================================================
// PROTECT ALL DEVICE APIs BELOW THIS LINE
// ==================================================

app.use("/api/devices", authenticateToken);


// ==================================================
// 3. GET ALL DEVICES
// ==================================================

app.get("/api/devices", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM devices ORDER BY id DESC"
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            devices: result.rows
        });

    } catch (error) {
        console.error("Error fetching devices:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch devices. Please try again."
        });
    }
});


// ==================================================
// 4. REGISTER A NEW DEVICE
// ==================================================

app.post("/api/devices", async (req, res) => {
    try {
        const {
            device_name,
            device_type,
            serial_number,
            assigned_to,
            disk_encrypted,
            screen_lock,
            antivirus_running
        } = req.body;

        if (
            typeof device_name !== "string" ||
            device_name.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Device name is required."
            });
        }

        if (!allowedDeviceTypes.includes(device_type)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid device type."
            });
        }

        if (
            typeof serial_number !== "string" ||
            serial_number.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Serial number is required."
            });
        }

        if (serial_number.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Serial number cannot exceed 100 characters."
            });
        }

        if (
            assigned_to !== undefined &&
            assigned_to !== null &&
            typeof assigned_to !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Assigned employee must be valid text."
            });
        }

        if (
            typeof disk_encrypted !== "boolean" ||
            typeof screen_lock !== "boolean" ||
            typeof antivirus_running !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "All security fields must be true or false."
            });
        }

        const cleanName = device_name.trim();
        const cleanSerial = serial_number.trim();
        const cleanAssignedTo = assigned_to
            ? assigned_to.trim()
            : null;

        const status =
            disk_encrypted && screen_lock && antivirus_running
                ? "Safe"
                : "Not Safe";

        const result = await pool.query(
            `INSERT INTO devices
            (
                device_name,
                device_type,
                serial_number,
                assigned_to,
                status,
                disk_encrypted,
                screen_lock,
                antivirus_running
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                cleanName,
                device_type,
                cleanSerial,
                cleanAssignedTo || null,
                status,
                disk_encrypted,
                screen_lock,
                antivirus_running
            ]
        );

        res.status(201).json({
            success: true,
            message: "Device registered successfully!",
            device: result.rows[0]
        });

    } catch (error) {
        console.error("Device registration error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This serial number is already registered."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to register device. Please try again."
        });
    }
});


// ==================================================
// 5. UPDATE DEVICE SECURITY
// ==================================================

app.put("/api/devices/:id/security", async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid device ID."
        });
    }

    const {
        disk_encrypted,
        screen_lock,
        antivirus_running
    } = req.body;

    if (
        typeof disk_encrypted !== "boolean" ||
        typeof screen_lock !== "boolean" ||
        typeof antivirus_running !== "boolean"
    ) {
        return res.status(400).json({
            success: false,
            message: "All security fields must be true or false."
        });
    }

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const existing = await client.query(
            "SELECT * FROM devices WHERE id = $1 FOR UPDATE",
            [id]
        );

        if (existing.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Device not found."
            });
        }

        const oldDevice = existing.rows[0];

        if (oldDevice.is_returned) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "Cannot update a device that has already been returned."
            });
        }

        const status =
            disk_encrypted && screen_lock && antivirus_running
                ? "Safe"
                : "Not Safe";

        const updates = [
            ["disk_encrypted", oldDevice.disk_encrypted, disk_encrypted],
            ["screen_lock", oldDevice.screen_lock, screen_lock],
            ["antivirus_running", oldDevice.antivirus_running, antivirus_running],
            ["status", oldDevice.status, status]
        ];

        const updated = await client.query(
            `UPDATE devices
             SET disk_encrypted = $1,
                 screen_lock = $2,
                 antivirus_running = $3,
                 status = $4,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $5
             RETURNING *`,
            [
                disk_encrypted,
                screen_lock,
                antivirus_running,
                status,
                id
            ]
        );

        for (const [field, oldValue, newValue] of updates) {
            if (oldValue !== newValue) {
                await client.query(
                    `INSERT INTO device_history
                    (device_id, action, field_changed, old_value, new_value, note)
                    VALUES ($1, $2, $3, $4, $5, $6)`,
                    [
                        id,
                        "SECURITY_UPDATED",
                        field,
                        String(oldValue),
                        String(newValue),
                        "Security information updated"
                    ]
                );
            }
        }

        await client.query("COMMIT");
        transactionStarted = false;

        res.status(200).json({
            success: true,
            message: "Device security updated successfully!",
            device: updated.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError.message);
            }
        }

        console.error("Security update error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update device security. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});


// ==================================================
// 6. GET DEVICE HISTORY
// ==================================================

app.get("/api/devices/:id/history", async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid device ID."
            });
        }

        const device = await pool.query(
            "SELECT id, device_name, serial_number FROM devices WHERE id = $1",
            [id]
        );

        if (device.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Device not found."
            });
        }

        const result = await pool.query(
            `SELECT *
             FROM device_history
             WHERE device_id = $1
             ORDER BY changed_at DESC`,
            [id]
        );

        res.status(200).json({
            success: true,
            device: device.rows[0],
            count: result.rows.length,
            history: result.rows
        });

    } catch (error) {
        console.error("History retrieval error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve device history."
        });
    }
});


// ==================================================
// 7. RETURN A DEVICE
// ==================================================

app.put("/api/devices/:id/return", async (req, res) => {
    const { id } = req.params;
    const { return_note } = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid device ID."
        });
    }

    if (
        typeof return_note !== "string" ||
        return_note.trim().length === 0
    ) {
        return res.status(400).json({
            success: false,
            message: "A reason for returning the device is required."
        });
    }

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const existing = await client.query(
            "SELECT * FROM devices WHERE id = $1 FOR UPDATE",
            [id]
        );

        if (existing.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Device not found."
            });
        }

        const device = existing.rows[0];

        if (device.is_returned) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "This device has already been returned."
            });
        }

        const updated = await client.query(
            `UPDATE devices
             SET is_returned = TRUE,
                 return_note = $1,
                 returned_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [return_note.trim(), id]
        );

        await client.query(
            `INSERT INTO device_history
             (device_id, action, note)
             VALUES ($1, $2, $3)`,
            [id, "DEVICE_RETURNED", return_note.trim()]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        res.status(200).json({
            success: true,
            message: "Device returned successfully!",
            device: updated.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError.message);
            }
        }

        console.error("Device return error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to return device. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});


// ==================================================
// 8. HANDLE UNKNOWN ROUTES
// ==================================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});


// ==================================================
// 9. ERROR HANDLING
// ==================================================

app.use((error, req, res, next) => {
    console.error("Server error:", error.message);

    if (
        error instanceof SyntaxError &&
        error.status === 400 &&
        "body" in error
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request. Please check your input."
        });
    }

    res.status(500).json({
        success: false,
        message: "An unexpected server error occurred."
    });
});


// ==================================================
// START SERVER
// ==================================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
