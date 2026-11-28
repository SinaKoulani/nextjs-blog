import { getAuth } from "@/api/generated/auth/auth";
import type { ChangePasswordDto } from "@/api/generated/nestBlogApi.schemas";
import { safeCall } from "@/api/err/safe-call";
import type { HttpResponseType } from "@/api/err/http-response";
import { extractToken } from "@/api/auth.token";

const { authControllerChangepassword, authControllerRefresh } = getAuth();

export function changeMyPassword(
  dto: ChangePasswordDto,
): Promise<HttpResponseType<void>> {
  return safeCall(() => authControllerChangepassword(dto));
}

export function refreshAccessToken(): Promise<HttpResponseType<string>> {
  return safeCall(async () => {
    const data: unknown = await authControllerRefresh();
    const token = extractToken(data);

    if (!token) {
      throw new Error("Unexpected response shape from POST /auth/refresh");
    }

    return token;
  });
}
