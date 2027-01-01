import { expect, test } from "vitest";
import { getCookieValue } from "./cookie.js";
import { COOKIE_NAME } from "../lib/session-cookie.js";

test('The cookie is present, return the cookie value', () => {
    const cookies = [
        'user-session=IN4rCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'user=adfeeageaEIe4r0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'session=adfiOO&RatiCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
    ]

    expect(getCookieValue(cookies, COOKIE_NAME)).toBe('IN4rCYVxyVWMr0h91PeHww');
})

test('The cookie is not present, return undefined', () => {
    const cookies = [
        'no-cookie=IN4rCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'user=adfeeageaEIe4r0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'session=adfiOO&RatiCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
    ]

    expect(getCookieValue(cookies, COOKIE_NAME)).toBeUndefined();
})

test('The cookie is present, but not the first one, return the cookie value', () => {
    const cookies = [
        'user=adfeeageaEIe4r0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'session=adfiOO&RatiCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'user-session=IN4rCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
    ]

    expect(getCookieValue(cookies, COOKIE_NAME)).toBe('IN4rCYVxyVWMr0h91PeHww');
})

test('Keeps = inside the value returns the correct value', () => {
    const cookies = [
        'user=adfeeage=aEIe4r0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'session=adfiOO&=RatiCYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
        'user-session=IN4r=CYVxyVWMr0h91PeHww; Path=/; Expires=Fri, 25 Dec 2026 16:56:40 GMT; HttpOnly; SameSite=Lax',
    ]

    expect(getCookieValue(cookies, COOKIE_NAME)).toBe('IN4r=CYVxyVWMr0h91PeHww');
})