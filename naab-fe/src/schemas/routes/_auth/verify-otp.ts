import {
  createSearchValidator,
  optionalEmailSearchParam,
  optionalEnumSearchParam,
  withDefaultSearchParam
} from '@/schemas/common/search-params';

export const verifyOtpSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam,
  type: withDefaultSearchParam(
    optionalEnumSearchParam(['email-verification', 'reset-password']),
    'email-verification'
  )
});
