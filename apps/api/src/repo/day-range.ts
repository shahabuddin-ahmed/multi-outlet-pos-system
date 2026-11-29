import { literal, Op, WhereOperators } from "sequelize";
import newSequelize from "../infra/sequelize";

export interface DayRange {
    from?: string;
    to?: string;
    timezone: string;
}

const startOfDay = (day: string, timezone: string): string => `(CAST(${day} AS timestamp) AT TIME ZONE ${timezone})`;

const startOfNextDay = (day: string, timezone: string): string => startOfDay(`CAST(${day} AS date) + 1`, timezone);

// The query must pass :from, :to and :timezone as replacements
export const dayRangeSql = (column: string, { from, to }: DayRange): string[] => {
    const conditions: string[] = [];
    if (from) {
        conditions.push(`${column} >= ${startOfDay(":from", ":timezone")}`);
    }
    if (to) {
        conditions.push(`${column} < ${startOfNextDay(":to", ":timezone")}`);
    }
    return conditions;
};

export const dayRangeWhere = ({ from, to, timezone }: DayRange): WhereOperators | undefined => {
    if (!from && !to) {
        return undefined;
    }
    const database = newSequelize();
    const zone = database.escape(timezone);
    const where: WhereOperators = {};
    if (from) {
        where[Op.gte] = literal(startOfDay(database.escape(from), zone));
    }
    if (to) {
        where[Op.lt] = literal(startOfNextDay(database.escape(to), zone));
    }
    return where;
};
