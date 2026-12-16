import axiosClient from "../../../../services/api/axiosClient";
import type { CitizenProfile, UpdateCitizenProfile } from "./profile";

const PROFILE_PATH = "/api/v1/citizen/profile";

export const profileApi = {
  get: (signal?: AbortSignal) =>
    axiosClient.get<CitizenProfile>(PROFILE_PATH, { signal }).then(response => response.data),
  update: (profile: UpdateCitizenProfile) =>
    axiosClient.put<CitizenProfile>(PROFILE_PATH, profile).then(response => response.data),
};
