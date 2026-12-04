import { act } from 'react';
import TestRenderer from 'react-test-renderer';
import { Platform } from 'react-native';

import { ParentEmbeddedPdfWebView } from '@/components/parent/shared/parent-embedded-pdf-webview';
import { buildPdfViewerLoadMessage } from '@/lib/pdf/mobile-pdf-webview-source';

type WebViewMessageHandler = (event: { nativeEvent: { data: string } }) => void;
type WebViewTerminateHandler = (event: { nativeEvent?: object }) => void;

type PdfWebViewHarness = {
  postMessage: jest.Mock;
  props: {
    source?: object;
    onMessage?: WebViewMessageHandler;
    onContentProcessDidTerminate?: WebViewTerminateHandler;
  } | null;
  mountCount: number;
};

function pdfWebViewHarness(): PdfWebViewHarness {
  const harness = (globalThis as { __pdfWebViewHarness?: PdfWebViewHarness }).__pdfWebViewHarness;
  if (!harness) {
    throw new Error('PDF WebView harness was not installed.');
  }
  return harness;
}

jest.mock('react-native-reanimated', () => {
  const { Text, View } = require('react-native');
  const builder = (): Record<string, unknown> => {
    const chain: Record<string, unknown> = {};
    for (const key of ['delay', 'duration', 'easing', 'springify', 'reduceMotion', 'withInitialValues']) {
      chain[key] = () => chain;
    }
    return chain;
  };
  const identity = (value: unknown) => value;
  const base: Record<string | symbol, unknown> = {
    __esModule: true,
    default: {
      View,
      Text,
      createAnimatedComponent: (Component: typeof View) => Component,
    },
    Easing: {
      bezier: () => identity,
      in: identity,
      out: identity,
      inOut: identity,
      cubic: identity,
      quad: identity,
      linear: identity,
    },
    ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
    cancelAnimation: () => undefined,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => ({ value: initial }),
    useAnimatedStyle: (factory: () => Record<string, unknown>) => factory(),
    useAnimatedScrollHandler: () => () => undefined,
    runOnJS: identity,
    withRepeat: identity,
    withTiming: identity,
    withSpring: identity,
    withDelay: (_delay: number, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[0],
  };
  return new Proxy(base, {
    get: (target, key) =>
      key in target ? target[key] : typeof key === 'string' && /^[A-Z]/.test(key) ? builder() : undefined,
  });
});

jest.mock('react-native-webview', () => {
  const React = require('react') as typeof import('react');
  const { View } = require('react-native') as typeof import('react-native');

  const state: PdfWebViewHarness = {
    postMessage: jest.fn(),
    props: null,
    mountCount: 0,
  };
  (globalThis as { __pdfWebViewHarness?: PdfWebViewHarness }).__pdfWebViewHarness = state;

  const WebView = React.forwardRef(function MockPdfWebView(
    props: NonNullable<PdfWebViewHarness['props']>,
    ref: React.Ref<{ postMessage: (message: string) => void }>,
  ) {
    state.props = props;
    React.useEffect(() => {
      state.mountCount += 1;
    }, []);
    React.useImperativeHandle(ref, () => ({
      postMessage: (message: string) => {
        state.postMessage(message);
      },
    }));
    return React.createElement(View, { testID: 'pdf-webview' });
  });

  return { WebView };
});

jest.mock('@/lib/pdf/use-pdf-viewer-assets', () => {
  const sources = {
    pdfModuleSource: 'pdf-module',
    workerModuleSource: 'pdf-worker',
    imageDecoders: { wasmBase64: {}, jsFallbacks: {} },
    imageDecodersError: null,
  };
  return {
    usePdfViewerAssets: () => ({
      sources,
      assetsFailed: false,
      assetsError: null,
      assetsReady: true,
    }),
  };
});

jest.mock('@/components/parent/garden/ui', () => {
  const React = require('react') as typeof import('react');
  const { Text } = require('react-native') as typeof import('react-native');
  const Button = ({ label }: { label: string }) => React.createElement(Text, null, label);
  return { GToyButton: Button, GOutlineButton: Button };
});

jest.mock('@/lib/use-mobile-error-reporter', () => ({
  useMobileErrorReporter: () => ({
    reportError: jest.fn(),
  }),
}));

const urlA = 'https://cdn.example/guide.pdf?token=a';
const urlB = 'https://cdn.example/guide.pdf?token=b';
const urlC = 'https://cdn.example/guide.pdf?token=c';

describe('ParentEmbeddedPdfWebView', () => {
  const originalOs = Platform.OS;
  let renderer: TestRenderer.ReactTestRenderer | undefined;

  beforeEach(() => {
    const harness = pdfWebViewHarness();
    harness.postMessage.mockClear();
    harness.mountCount = 0;
    harness.props = null;
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
  });

  afterEach(() => {
    if (renderer) {
      act(() => {
        renderer?.unmount();
      });
      renderer = undefined;
    }
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
  });

  function renderViewer(url: string) {
    act(() => {
      renderer = TestRenderer.create(<ParentEmbeddedPdfWebView url={url} />);
    });
  }

  function emitReady() {
    const onMessage = pdfWebViewHarness().props?.onMessage;
    if (!onMessage) {
      throw new Error('PDF WebView is not mounted.');
    }
    act(() => {
      onMessage({ nativeEvent: { data: 'pdf-viewer-ready' } });
    });
  }

  it('sends each new document url while the pdf.js shell stays ready', () => {
    renderViewer(urlA);
    const shellSource = pdfWebViewHarness().props?.source;
    emitReady();

    expect(pdfWebViewHarness().postMessage.mock.calls).toEqual([
      [buildPdfViewerLoadMessage(urlA)],
    ]);
    expect(pdfWebViewHarness().mountCount).toBe(1);

    pdfWebViewHarness().postMessage.mockClear();
    act(() => {
      renderer?.update(<ParentEmbeddedPdfWebView url={urlB} />);
    });
    expect(pdfWebViewHarness().props?.source).toBe(shellSource);
    expect(pdfWebViewHarness().postMessage.mock.calls).toEqual([
      [buildPdfViewerLoadMessage(urlB)],
    ]);

    pdfWebViewHarness().postMessage.mockClear();
    act(() => {
      renderer?.update(<ParentEmbeddedPdfWebView url={urlC} />);
    });
    expect(pdfWebViewHarness().props?.source).toBe(shellSource);
    expect(pdfWebViewHarness().mountCount).toBe(1);
    expect(pdfWebViewHarness().postMessage.mock.calls).toEqual([
      [buildPdfViewerLoadMessage(urlC)],
    ]);
  });

  it('waits for a new shell ready message after the viewer process is replaced', () => {
    renderViewer(urlA);
    emitReady();
    pdfWebViewHarness().postMessage.mockClear();

    const terminate = pdfWebViewHarness().props?.onContentProcessDidTerminate;
    if (!terminate) {
      throw new Error('PDF WebView is not mounted.');
    }
    act(() => {
      terminate({ nativeEvent: {} });
    });

    expect(pdfWebViewHarness().mountCount).toBe(2);
    expect(pdfWebViewHarness().postMessage).not.toHaveBeenCalled();

    emitReady();
    expect(pdfWebViewHarness().postMessage.mock.calls).toEqual([
      [buildPdfViewerLoadMessage(urlA)],
    ]);
  });

  it('sends a fresh url to the new shell after the error state removed the old one', () => {
    renderViewer(urlA);
    emitReady();

    const onMessage = pdfWebViewHarness().props?.onMessage;
    if (!onMessage) {
      throw new Error('PDF WebView is not mounted.');
    }
    act(() => {
      onMessage({ nativeEvent: { data: 'pdf-error' } });
    });
    expect(renderer?.root.findAllByProps({ testID: 'pdf-webview' })).toHaveLength(0);

    pdfWebViewHarness().postMessage.mockClear();
    act(() => {
      renderer?.update(<ParentEmbeddedPdfWebView url={urlB} />);
    });
    expect(pdfWebViewHarness().mountCount).toBe(2);
    expect(pdfWebViewHarness().postMessage).not.toHaveBeenCalled();

    emitReady();
    expect(pdfWebViewHarness().postMessage.mock.calls).toEqual([
      [buildPdfViewerLoadMessage(urlB)],
    ]);
  });
});
