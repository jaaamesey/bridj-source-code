import "dotenv/config";
import {
  Generator,
  SqliteDialect as CodegenSqliteDialect,
} from "kysely-codegen";
import { Kysely, SqliteDialect } from "kysely";
import Database from "better-sqlite3";
import fs from "fs/promises";

const accountId = process.env.CF_ACCOUNT_ID;
const databaseId = process.env.CF_D1_ID;
const token = process.env.CF_D1_TOKEN;

async function generateSchema() {
  let res: Response;
  do {
    res = await fetch(
      `https://api.cloudflare.com/client/v4
/accounts/${accountId}/d1/database/${databaseId}/export`,
      {
        headers: new Headers({ Authorization: `Bearer ${token}` }),
        body: JSON.stringify({
          dump_options: { no_data: true, no_schema: false },
          output_format: "polling",
        }),
        method: "POST",
      },
    );
  } while (res.status === 202);

  if (!res.ok) {
    throw new Error("Fetching schema failed: " + res.status);
  }

  const body = await res.json();
  const url = body.result.result.signed_url;
  if (!url) {
    console.error(body);
    throw new Error("Could not parse schema url");
  }
  const schemaSql = await (await fetch(url)).text();
  const generator = new Generator();
  const database = new Database(":memory:").exec(schemaSql);
  const dialect = new SqliteDialect({
    database,
  });
  const code = await generator.generate({
    db: new Kysely({ dialect }),
    dialect: new CodegenSqliteDialect(),
  });
  database.close();

  const fileName = "./database_tools/_generated_schema.d.ts";
  await fs.writeFile(fileName, code);
  console.log(`Fetched schema and wrote converted types to ${fileName}.`);
}

generateSchema();
