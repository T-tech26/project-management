export const getCookieValue = (setCookie: string[] | undefined, name: string): string | undefined => {
    const cookie = setCookie?.find(entry => entry.startsWith(`${name}=`));
    if(!cookie) return undefined;
    
    const nameAndValue = cookie.split(';')[0]??'';
    return nameAndValue.slice(nameAndValue.indexOf('=') + 1);
}