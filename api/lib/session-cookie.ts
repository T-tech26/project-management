import type { CookieOptions } from "express";

export const COOKIE_NAME = 'user-session';

export const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
};