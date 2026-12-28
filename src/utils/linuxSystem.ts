// The visitor's Linux as the browser names it, "linux" when it names none, and nothing on any other system.
export function linuxOf(agent: string) {
  return /Linux/.test(agent) && !/Android/.test(agent)
    ? (/Ubuntu|Debian|Fedora|openSUSE/i.exec(agent) ?? ['linux'])[0].toLowerCase()
    : '';
}
