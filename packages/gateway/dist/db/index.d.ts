import { Database } from "bun:sqlite";
import * as schema from "./schema.js";
export declare function getDb(): import("drizzle-orm/bun-sqlite").BunSQLiteDatabase<typeof schema> & {
    $client: Database;
};
//# sourceMappingURL=index.d.ts.map