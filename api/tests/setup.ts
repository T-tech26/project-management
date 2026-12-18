import { config } from 'dotenv'

config({ 
    path: '.env.test',
    override: true
});

const dbUrl = process.env.DATABASE_URL;

if(!dbUrl) throw new Error('DATABASE_URL is missing');

const databaseName = new URL(dbUrl).pathname.replace(/^\//, '');

if(!databaseName.endsWith('_test')) {
    throw new Error(`Refusing to run tests: database ${databaseName} does not end with _test`);
}