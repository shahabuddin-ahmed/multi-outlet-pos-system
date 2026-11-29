import { col, fn, literal, where as sqlWhere, WhereOptions } from "sequelize";
import { UserRole } from "../constant/auth";
import "../model/association";
import type { UserRow } from "../model/association";
import Outlet from "../model/outlet";
import User, { UserInterface } from "../model/user";

// A user together with their outlet: what login and every signed-in request need to know
export interface AccountRecord {
    id: number;
    publicId: string;
    email: string;
    passwordHash: string;
    fullName: string;
    role: UserRole;
    isActive: boolean;
    tokenVersion: number;
    // The outlet fields are all null for head office
    outletId: number | null;
    outletPublicId: string | null;
    outletCode: string | null;
    outletName: string | null;
    outletIsActive: boolean | null;
}

// A saved row: the database has filled every field
export type UserRecord = Required<UserInterface>;

export type NewUser = Pick<UserRecord, "email" | "passwordHash" | "fullName" | "role" | "outletId">;

export interface UserRepoInterface {
    create(user: NewUser): Promise<UserRecord>;
    findByEmail(email: string): Promise<AccountRecord | null>;
    findByPublicId(publicId: string): Promise<AccountRecord | null>;
    changePassword(id: number, passwordHash: string): Promise<void>;
    deactivate(id: number): Promise<void>;
}

const toAccount = (user: UserRow): AccountRecord => ({
    id: user.id!,
    publicId: user.publicId,
    email: user.email,
    passwordHash: user.passwordHash,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    tokenVersion: user.tokenVersion,
    outletId: user.outletId,
    outletPublicId: user.outlet?.publicId ?? null,
    outletCode: user.outlet?.code ?? null,
    outletName: user.outlet?.name ?? null,
    outletIsActive: user.outlet?.isActive ?? null,
});

export class UserRepo implements UserRepoInterface {
    public async create(user: NewUser): Promise<UserRecord> {
        const created = await User.create(user);
        return created.get({ plain: true }) as UserRecord;
    }

    // Ignores upper and lower case, like the unique index on lower(email).
    // The email is compared as a value: inside fn() Sequelize would double every "$" in it.
    public async findByEmail(email: string): Promise<AccountRecord | null> {
        return this.findAccount(sqlWhere(fn("lower", col("users.email")), email.toLowerCase()));
    }

    public async findByPublicId(publicId: string): Promise<AccountRecord | null> {
        return this.findAccount({ publicId });
    }

    // The new password and the end of earlier logins are one statement
    public async changePassword(id: number, passwordHash: string): Promise<void> {
        await User.update({ passwordHash, tokenVersion: literal("token_version + 1") }, { where: { id } });
    }

    public async deactivate(id: number): Promise<void> {
        await User.update({ isActive: false }, { where: { id } });
    }

    private async findAccount(where: WhereOptions<UserInterface> | ReturnType<typeof sqlWhere>) {
        const user = await User.findOne({
            where,
            // Head office has no outlet
            include: [{ model: Outlet, as: "outlet", required: false }],
        });
        return user ? toAccount(user as UserRow) : null;
    }
}

export const newUserRepo = async (): Promise<UserRepoInterface> => {
    return new UserRepo();
};
