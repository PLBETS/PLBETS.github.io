// The only code that sends authentication. The destination is fixed, never user supplied.
const REPO = 'PLBETS/PLBETS.github.io';
const BRANCH = 'main';
const FILE = 'data/bets.json';
const URL = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
export const repository = Object.freeze({name:REPO, branch:BRANCH, path:FILE});
export class GitHubStorage {
    #token;
    constructor(token) {
        if (typeof token !== 'string' || !/^github_pat_[A-Za-z0-9_]+$/.test(token)) throw new Error('Enter a fine-grained GitHub token beginning with github_pat_.');
        this.#token = token;
    }
    dispose() { this.#token = ''; }
    async #request(method, body) {
        if (!this.#token) throw new Error('Session ended. Connect again.');
        let response;
        try {
            response = await fetch(URL + (method === 'GET' ? '?ref='+BRANCH+'&t='+Date.now() : ''), {
                method, cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
                signal:AbortSignal.timeout(30000),
                headers:{Accept:'application/vnd.github+json', Authorization:'Bearer '+this.#token,
                    'X-GitHub-Api-Version':'2022-11-28', ...(body ? {'Content-Type':'application/json'} : {})},
                ...(body ? {body:JSON.stringify(body)} : {})
            });
        } catch {
            throw new Error(method === 'PUT' ? 'Publish could not be confirmed. Your draft is intact. Retry Save & Publish to verify whether GitHub received it before writing again.' : 'Cannot reach GitHub. Check your connection and try again.');
        }
        if (!this.#token) throw new Error('Session ended. Connect again.');
        if (!response.ok) {
            const messages = {
                401:'GitHub rejected the token. It may be invalid, expired or revoked. Disconnect and connect with a new fine-grained token.',
                403:'GitHub denied access or its rate limit was reached. Check the selected repository, Contents: Read and write permission, token approval, and GitHub rate limits.',
                404:'GitHub could not find data/bets.json on main, or this token cannot access the repository. Install the upgrade and select PLBETS.github.io for the token.',
                409:'GitHub has a conflicting change. Your draft is intact. Reload from GitHub before editing again.',
                422:'GitHub rejected the update. Check that main allows direct commits and Contents: Read and write is enabled.',
                429:'GitHub rate limit reached. Wait before trying again.'
            };
            const error = new Error(messages[response.status] || 'GitHub request failed (HTTP '+response.status+'). Your draft is intact.');
            error.status = response.status;
            throw error;
        }
        return response.json();
    }
    async read() {
        const file = await this.#request('GET');
        if (file.type !== 'file' || file.encoding !== 'base64' || typeof file.sha !== 'string') throw new Error('GitHub returned an unsupported data file.');
        let doc;
        try {
            const bytes = Uint8Array.from(atob(file.content.replace(/\s/g,'')), c => c.charCodeAt(0));
            doc = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
        } catch { throw new Error('The GitHub data file is not valid UTF-8 JSON. No changes were made.'); }
        return {sha:file.sha, doc:globalThis.PLBetsData.validate(doc)};
    }
    async publish(doc, expectedSha) {
        globalThis.PLBetsData.validate(doc);
        const latest = await this.read();
        if (latest.sha !== expectedSha) {
            // Recover safely if a previous PUT succeeded but its response was lost.
            if (JSON.stringify(latest.doc) === JSON.stringify(doc)) return {sha:latest.sha, recovered:true};
            throw new Error('The betting data changed on GitHub since you connected. Nothing was overwritten. Your draft is intact; export it, then reload from GitHub and reapply your changes.');
        }
        const bytes = new TextEncoder().encode(JSON.stringify(doc, null, 2)+'\n');
        if (bytes.length > 950000) throw new Error('Betting data is too large for this lightweight editor. No changes were published.');
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        const result = await this.#request('PUT', {
            message:'Update bets via PLBETS admin', branch:BRANCH, sha:expectedSha, content:btoa(binary)
        });
        if (!result.content?.sha) throw new Error('GitHub did not confirm the saved file. Retry Save & Publish to verify it.');
        return {sha:result.content.sha, commit:result.commit?.sha};
    }
}
