import { EmptyResultError } from "sequelize";

// Runs a create made with ignoreDuplicates (INSERT ... ON CONFLICT DO NOTHING). Sequelize reports
// "no row written" as an EmptyResultError, which here means the row is already there: null.
// A second request for the same row waits until the first one commits or rolls back.
export const insertUnlessTaken = async <T>(insert: () => Promise<T>): Promise<T | null> => {
    try {
        return await insert();
    } catch (error) {
        if (error instanceof EmptyResultError) {
            return null;
        }
        throw error;
    }
};
