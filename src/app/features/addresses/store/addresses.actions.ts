import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Address, AddressInput } from '../../models/address';

export const AddressesActions = createActionGroup({
  source: 'Addresses',
  events: {
    'Load Addresses': emptyProps(),
    'Load Addresses Success': props<{ addresses: Address[] }>(),
    'Load Addresses Failure': props<{ error: string }>(),

    'Add Address': props<{ address: AddressInput }>(),
    'Add Address Success': props<{ address: Address }>(),
    'Add Address Failure': props<{ error: string }>(),

    'Update Address': props<{ id: string; address: AddressInput }>(),
    'Update Address Success': props<{ address: Address }>(),
    'Update Address Failure': props<{ error: string }>(),

    'Delete Address': props<{ id: string }>(),
    'Delete Address Success': props<{ id: string }>(),
    'Delete Address Failure': props<{ id: string; error: string }>(),

    /** Chooses the delivery address for the current checkout. */
    'Select Address': props<{ id: string }>(),
    'Clear Form Error': emptyProps(),
  },
});
