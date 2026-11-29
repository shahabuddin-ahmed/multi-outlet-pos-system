import { MenuItemRecord } from "../../repo/menu-item";

export interface MenuItemDto {
    id: string;
    sku: string;
    name: string;
    basePriceCents: number;
    isActive: boolean;
    createdAt: Date;
}

export const toMenuItemDto = (item: MenuItemRecord): MenuItemDto => ({
    id: item.publicId,
    sku: item.sku,
    name: item.name,
    basePriceCents: item.basePriceCents,
    isActive: item.isActive,
    createdAt: item.createdAt,
});
