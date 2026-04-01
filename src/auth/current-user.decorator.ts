import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export interface JwtPayload {
    userId: number,
    email: string,
    username: string,
    role: string,
}

export const CurrentUser = createParamDecorator(
    (data: keyof JwtPayload | 'all', ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        const user: JwtPayload = request.user;
        if (!user) { return null; }
        if (data === 'all') { return user; }
        return data ? user?.[data] : user.userId;
    }
)
