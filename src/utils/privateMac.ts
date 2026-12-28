// An address the device or its software made up, such as a phone's random one for Wi-Fi. The first byte's second lowest bit
// says that it isn't from a maker, and its lowest that it means a group of devices. The online MCP tools use this too.
export function isPrivateMacAddress(address: string) {
  return /^[0-9A-F]{6}/i.test(address.trim().replace(/[.:-]/g, '')) && (Number.parseInt(address.trim().slice(0, 2), 16) & 0b11) === 0b10;
}
