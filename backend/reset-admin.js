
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

async function resetAdminPassword() {
    try {
        const email = (await ask("Enter existing admin email: "))
            .trim()
            .toLowerCase();

        const newPassword = await ask("Enter your new password: ");

        if (newPassword.length < 8) {
            throw new Error("Password must contain at least 8 characters.");
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);

        const result = await pool.query(
            `UPDATE users
             SET password_hash = $1
             WHERE email = $2 AND role = 'admin'
             RETURNING id, name, email`,
            [passwordHash, email]
        );

        if (result.rows.length === 0) {
            console.log("No administrator account found with that email.");
        } else {
            console.log("\nAdministrator password reset successfully!");
            console.log("Account:", result.rows[0].email);
        }

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        rl.close();
        await pool.end();
    }
}

resetAdminPassword();
