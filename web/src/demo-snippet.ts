/**
 * What Kiro wrote in requests/adapters.py in the real-history test (docs/kiro-runs/rehearsal_requests2023_guarded.diff),
 * without the acknowledgement comment: the urlopen(..., chunked=chunked) call that the 2020-02-18 Revert buried.
 */
export const DEMO_REPO = 'requests';

/** The tombstone the demo must raise (requests, 2020-02-18 Revert). */
export const DEMO_STONE_ID = 'a36a5b61502a63ed9b4b2b875e7420e118a72156';

export const DEMO_SNIPPET = `    def send(self, request, stream=False, timeout=None, verify=True, cert=None, proxies=None):
        conn = self.get_connection(request.url, proxies)
        url = self.request_url(request, proxies)
        chunked = not (request.body is None or "Content-Length" in request.headers)

        try:
            resp = conn.urlopen(
                method=request.method,
                url=url,
                body=request.body,
                headers=request.headers,
                redirect=False,
                assert_same_host=False,
                preload_content=False,
                decode_content=False,
                retries=self.max_retries,
                timeout=timeout,
                chunked=chunked,
            )

        except (ProtocolError, OSError) as err:
            raise ConnectionError(err, request=request)
`;

/** A piece of the demo note: plain text, or a link (shown only when the address is a plain github.com one). */
export type NotePart = string | { text: string; href: string };

/**
 * Shown in the lead card of the demo stone only. A fixed note about the demo, not live data: the facts were checked by hand on the date in the text.
 * requests re-added the change in 2023 (PR #6226); issue #4965, the bug behind the 2020 revert, was still open then.
 */
export const DEMO_NOTE: readonly NotePart[] = [
  'requests re-added this in 2023 after review (',
  { text: '#6226', href: 'https://github.com/psf/requests/pull/6226' },
  '); ',
  { text: '#4965', href: 'https://github.com/psf/requests/issues/4965' },
  ", the bug behind the 2020 revert, is still open (checked 2026-11-29). The guard doesn't forbid: it makes the agent check first.",
];
