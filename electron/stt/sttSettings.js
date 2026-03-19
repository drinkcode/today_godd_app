/**
 * STT 설정 관리
 *
 * electron-store를 사용하여 GPU/CPU 선택 등
 * STT 관련 설정을 영속화합니다.
 */

const Store = require('electron-store');

const store = new Store({
  name: 'stt-settings',
  defaults: {
    provider: 'auto',     // 'auto' | 'cpu' | 'cuda' | 'directml'
    gpuDeviceId: 0,        // GPU 장치 ID
  },
});

function getProviderSetting() {
  return {
    provider: store.get('provider', 'auto'),
    gpuDeviceId: store.get('gpuDeviceId', 0),
  };
}

function setProviderSetting(provider, gpuDeviceId) {
  if (provider !== undefined) store.set('provider', provider);
  if (gpuDeviceId !== undefined) store.set('gpuDeviceId', gpuDeviceId);
  console.log('[STT-Settings] Updated:', JSON.stringify(getProviderSetting()));
}

module.exports = { getProviderSetting, setProviderSetting };
