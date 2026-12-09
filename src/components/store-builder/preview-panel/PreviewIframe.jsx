import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Renders its children inside a real <iframe>, so the storefront gets a real
// viewport of the device's size. That is what makes position:fixed elements
// (bottom tabs, popups) stay inside the phone and makes responsive styles
// (sm:, md:, lg:) react to the phone width instead of the browser width.
//
// React still owns the tree (portal), so state, cart, login and events work
// exactly as before. The iframe itself is never re-created while mounted.

const BLANK = '<!doctype html><html><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<style>html,body{margin:0;padding:0;height:100%;}</style>'
    + '</head><body></body></html>';

const isStyleNode = (n) => n.nodeType === 1 && (
    n.tagName === 'STYLE' || (n.tagName === 'LINK' && /stylesheet/i.test(n.getAttribute('rel') || ''))
);

// Keep the iframe head in step with the app's head (Tailwind css, icon fonts,
// the Google font link the storefront adds later, dev-server style tags).
const mirrorStyles = (doc) => {
    const parentHead = document.head;
    const clones = new Map();

    const sync = () => {
        const current = Array.from(parentHead.children).filter(isStyleNode);
        current.forEach((node) => {
            const existing = clones.get(node);
            if (!existing) {
                const clone = node.cloneNode(true);
                clones.set(node, clone);
                doc.head.appendChild(clone);
            } else if (node.tagName === 'STYLE' && existing.textContent !== node.textContent) {
                existing.textContent = node.textContent;
            }
        });
        Array.from(clones.keys()).forEach((node) => {
            if (!current.includes(node)) {
                const c = clones.get(node);
                if (c && c.parentNode) c.parentNode.removeChild(c);
                clones.delete(node);
            }
        });
    };

    sync();
    const mo = new MutationObserver(sync);
    mo.observe(parentHead, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
};

const PreviewIframe = ({ children, className, style, title = 'Store preview' }) => {
    const ref = useRef(null);
    const [mountNode, setMountNode] = useState(null);

    useEffect(() => {
        const iframe = ref.current;
        if (!iframe) return undefined;
        let stop = null;

        const setup = () => {
            const doc = iframe.contentDocument;
            if (!doc || !doc.body) return;
            if (stop) stop();
            stop = mirrorStyles(doc);
            doc.documentElement.className = document.documentElement.className;
            doc.body.className = document.body.className;
            setMountNode(doc.body);
        };

        iframe.addEventListener('load', setup);
        // Chrome can finish the srcdoc load before the listener is attached.
        if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete'
            && iframe.contentDocument.body && iframe.contentDocument.body.childNodes.length === 0
            && iframe.contentDocument.head.children.length > 0) {
            setup();
        }
        return () => {
            iframe.removeEventListener('load', setup);
            if (stop) stop();
        };
    }, []);

    return (
        <>
            <iframe
                ref={ref}
                title={title}
                srcDoc={BLANK}
                className={className}
                style={{ border: 0, display: 'block', width: '100%', height: '100%', background: '#fff', ...style }}
            />
            {mountNode && createPortal(children, mountNode)}
        </>
    );
};

export default PreviewIframe;
