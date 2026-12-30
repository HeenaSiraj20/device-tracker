const readline = require("readline");
const bcrypt = require("bcryptjs");
const pool = require("./config/database");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        const name = (await ask("Enter administrator name: ")).trim();
        const email = (await ask("Enter administrator email: "))
            .trim()
            .toLowerCase();
        const password = await ask("Create administrator password: ");

        if (!name || !email || password.length < 8) {
            throw new Error(
                "Name and email are required. Password must be at least 8 characters."
            );
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)`,
            [name, email, passwordHash, "admin"]
        );

        console.log("\nAdministrator account created successfully!");
        console.log("Email:", email);
    } catch (error) {
        if (error.code === "23505") {
            console.error("\nAn account with this email already exists.");
        } else {
            console.error("\nError:", error.message);
        }
    } finally {
        rl.close();
        await pool.end();
    }
}

createAdmin();