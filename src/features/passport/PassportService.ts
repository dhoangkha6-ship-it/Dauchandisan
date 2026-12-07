import { usePassportStore } from '../../stores/passportStore';
import { hydrateCharacterStoreFromServer } from '../character/services/character.service';
import { passportRepository, type PassportApiBundleResponse } from './PassportRepository';

export const passportService = {
  async loadMyPassport(): Promise<PassportApiBundleResponse> {
    const bundle = await passportRepository.getMyPassport();
    usePassportStore.getState().hydrateFromBundle(bundle);
    if (bundle.character) {
      hydrateCharacterStoreFromServer(bundle.character);
    }
    return bundle;
  },

  async issuePrimaryPassport(): Promise<PassportApiBundleResponse> {
    const store = usePassportStore.getState();
    store.setIssuingStatus();
    try {
      const bundle = await passportRepository.issuePassport();
      store.hydrateFromBundle(bundle, { highlightNew: !bundle.alreadyIssued });
      if (bundle.character) {
        hydrateCharacterStoreFromServer(bundle.character);
      }
      return bundle;
    } catch (err) {
      // Recover cleanly if issuance failed before server committed
      if (!usePassportStore.getState().passportId) {
        usePassportStore.getState().resetPassport();
      }
      throw err;
    }
  },
};
