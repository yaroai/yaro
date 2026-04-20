import { faker } from "@faker-js/faker";
import { getPool } from "../src/db";
import { insertContact } from "../src/server/contacts-store";

const count = Math.max(1, Number.parseInt(process.argv[2] ?? "15", 10) || 15);

faker.seed(2026_04_12);

for (let i = 0; i < count; i++) {
	const hasEmail = faker.datatype.boolean({ probability: 0.85 });
	const hasPhone = faker.datatype.boolean({ probability: 0.9 });

	await insertContact({
		email: hasEmail ? faker.internet.email() : null,
		name: faker.person.fullName(),
		phoneNumber: hasPhone ? faker.phone.number() : null,
	});
}

const pool = getPool();
if (pool) {
	await pool.end();
}

console.log(`Seeded ${count} fake contacts.`);
