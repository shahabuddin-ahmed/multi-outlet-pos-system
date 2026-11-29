import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { OUTLET_LIMITS } from "../constant/catalog";

export interface OutletInterface {
    id?: number;
    publicId?: string;
    code: string;
    name: string;
    address: string | null;
    phone: string | null;
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

class Outlet extends Model<OutletInterface> implements OutletInterface {
    public id?: number;
    public publicId!: string;
    public code!: string;
    public name!: string;
    public address!: string | null;
    public phone!: string | null;
    public isActive!: boolean;
    public readonly createdAt?: Date;
    public readonly updatedAt?: Date;
}

Outlet.init(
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
        code: {
            type: new DataTypes.STRING(OUTLET_LIMITS.CODE_MAX),
            allowNull: false,
        },
        name: {
            type: new DataTypes.STRING(OUTLET_LIMITS.NAME_MAX),
            allowNull: false,
        },
        address: {
            type: new DataTypes.STRING(OUTLET_LIMITS.ADDRESS_MAX),
            allowNull: true,
        },
        phone: {
            type: new DataTypes.STRING(OUTLET_LIMITS.PHONE_MAX),
            allowNull: true,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: "outlets",
        freezeTableName: true,
        timestamps: true,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "outlets",
    }
);

export default Outlet;
