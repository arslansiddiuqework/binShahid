import { AdminModel } from "./admin.model.ts";

export const adminsService = {
  async list(limit = 100) {
    const admins = await AdminModel.find().sort({ createdAt: -1 }).limit(limit);
    return admins.map((a) => a.toJSON());
  },
};
