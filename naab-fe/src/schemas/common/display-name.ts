import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import { z } from 'zod';

export interface DisplayNameSchemaMessages {
  min: string;
  max: string;
}

export function createDisplayNameSchema(messages: DisplayNameSchemaMessages) {
  return z
    .string()
    .trim()
    .min(DISPLAY_NAME_MIN_LENGTH, { message: messages.min })
    .max(DISPLAY_NAME_MAX_LENGTH, { message: messages.max });
}
