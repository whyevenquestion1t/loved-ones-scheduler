import { AppRegistry, type RootTag } from 'react-native';
import { localApiOrigin } from '../src/api/allowlist';
import { configureApp } from '../src/config';
import { seedPreviewSession } from '../src/api/preview';
import { resolveHostedPreview } from '../src/preview/hostedConfig';
import App from '../src/App';
import { sampleDraft } from '../src/preview/sampleDraft';
import './fonts.css';

type RuntimeConfig = {
  apiBaseUrl?: string;
  dataSource?: string;
};

const params = new URLSearchParams(window.location.search);
const path = window.location.pathname;
const wantsDraft =
  params.get('filled') === '1' || path.startsWith('/schedule/preview');
const dev = import.meta.env.DEV;
const runtime = (
  window as Window & {__LOVED_ONES_CONFIG__?: RuntimeConfig}
).__LOVED_ONES_CONFIG__;
const hosted = resolveHostedPreview({
  runtimeApiBaseUrl: runtime?.apiBaseUrl,
  buildApiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  runtimeDataSource: runtime?.dataSource,
  buildDataSource: import.meta.env.VITE_DATA_SOURCE,
  querySource: params.get('source'),
  localApiOrigin: dev ? localApiOrigin(params.get('api')) : null,
  dev,
});

configureApp({
  dataSource: hosted.dataSource,
  apiBaseUrl: hosted.apiBaseUrl,
  latencyMs: Number(params.get('latency') || 0) || 0,
  messagesError: params.get('fail') === '1' ? 'Failed to load messages' : null,
  initialEmail: params.has('email') ? params.get('email') || null : undefined,
  initialDraft: wantsDraft ? sampleDraft() : null,
  webOrigin: window.location.origin,
});

if (
  path.startsWith('/success') &&
  params.get('details') === '1' &&
  !params.get('session_id')
) {
  const sessionId = seedPreviewSession(sampleDraft());
  const url = new URL(window.location.href);
  url.searchParams.set('session_id', sessionId);
  window.history.replaceState(null, '', `${url.pathname}${url.search}`);
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root');
}

AppRegistry.registerComponent('LovedOnes', () => App);
AppRegistry.runApplication('LovedOnes', {
  // React Native Web mounts into the DOM node. The native RootTag type is not
  // a DOM element, so the preview entry adapts it here.
  rootTag: root as unknown as RootTag,
  initialProps: {},
});
