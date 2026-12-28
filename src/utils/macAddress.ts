import type { Ref } from 'vue';
import { useValidation } from '@/composable/validation';

const macAddressValidationRules = [
  {
    message: 'Invalid MAC address',
    validator: (value: string) => value.trim().match(/^([0-9A-F]{2}[:-]){2,5}([0-9A-F]{2})$/i),
  },
];

function macAddressValidation(value: Ref) {
  return useValidation({
    source: value,
    rules: macAddressValidationRules,
  });
}

const partialMacAddressValidationRules = [
  {
    message: 'Invalid partial MAC address',
    validator: (value: string) => value.trim().match(/^([0-9a-f]{2}[:\-. ]){0,5}([0-9a-f]{0,2})$/i),
  },
];

function usePartialMacAddressValidation(value: Ref) {
  return useValidation({
    source: value,
    rules: partialMacAddressValidationRules,
  });
}

// An address the device or its software made up, such as a phone's random one for Wi-Fi. The first byte's second lowest bit
// says that it isn't from a maker, and its lowest that it means a group of devices.
function isPrivateMacAddress(address: string) {
  return /^[0-9A-F]{6}/i.test(address.trim().replace(/[.:-]/g, '')) && (Number.parseInt(address.trim().slice(0, 2), 16) & 0b11) === 0b10;
}

export { isPrivateMacAddress, macAddressValidation, macAddressValidationRules, partialMacAddressValidationRules, usePartialMacAddressValidation };
