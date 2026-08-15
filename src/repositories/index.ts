/**
 * Repository barrel.
 *
 * Services import from here so that swapping an implementation — a cached
 * decorator, a read-replica variant — is a one-line change in this file rather
 * than an edit at every call site.
 */
export { userRepository } from "@/repositories/user.repository";
export { productRepository } from "@/repositories/product.repository";
export { orderRepository } from "@/repositories/order.repository";
export { searchRepository } from "@/repositories/search.repository";
export { settingRepository, SettingKey } from "@/repositories/setting.repository";
export { BaseRepository, type PrismaTransaction } from "@/repositories/base.repository";
