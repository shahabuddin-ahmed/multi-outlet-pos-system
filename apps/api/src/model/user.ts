import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { USER_LIMITS, UserRole } from "../constant/auth";

export interface UserInterface {
    id?: number;
    publicId?: string;
    email: string;
    passwordHash: string;
    fullName: string;
    role: UserRole;
    outletId: number | null;
    isActive?: boolean;
    tokenVersion?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

class User extends Model<UserInterface> implements UserInterface {
    public id?: number;
    public publicId!: string;
    public email!: string;
    public passwordHash!: string;
    public fullName!: string;
    public role!: UserRole;
    public outletId!: number | null;
    public isActive!: boolean;
    public tokenVersion!: number;
    public readonly createdAt?: Date;
    public readonly updatedAt?: Date;
}

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        publicId: {
            type: DataTypes.UUID,
            allowNull: false,
            defaultValue: DataTypes.UUIDV4,
        },
        email: {
            type: new DataTypes.STRING(USER_LIMITS.EMAIL_MAX),
            allowNull: false,
        },
        passwordHash: {
            type: new DataTypes.STRING(USER_LIMITS.PASSWORD_HASH_MAX),
            allowNull: false,
        },
        fullName: {
            type: new DataTypes.STRING(USER_LIMITS.NAME_MAX),
            allowNull: false,
        },
        role: {
            type: new DataTypes.STRING(USER_LIMITS.ROLE_MAX),
            allowNull: false,
        },
        outletId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        tokenVersion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        tableName: "users",
        freezeTableName: true,
        timestamps: true,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "users",
    }
);

export default User;
