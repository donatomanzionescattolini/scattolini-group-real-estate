const WEB3FORMS_URL = 'https://api.web3forms.com/submit';

const ACCESS_KEY = process.env.WEB3FORMS_KEY || process.env.VITE_WEB3FORMS_KEY || '';

async function readJsonBody(req) {
    if (req.body && typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string' && req.body.length) {
        try {
            return JSON.parse(req.body);
        } catch {
            return {};
        }
    }
    return await new Promise((resolve) => {
        let data = '';
        req.on('data', (chunk) => (data += chunk));
        req.on('end', () => {
            try {
                resolve(data ? JSON.parse(data) : {});
            } catch {
                resolve({});
            }
        });
        req.on('error', () => resolve({}));
    });
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.status(405).json({success: false, message: 'Method not allowed'});
        return;
    }

    if (!ACCESS_KEY) {
        res.status(500).json({success: false, message: 'WEB3FORMS_KEY is not configured on the server'});
        return;
    }

    const {subject, fromName, fields} = await readJsonBody(req);
    if (!subject || !fromName || !fields || typeof fields !== 'object') {
        res.status(400).json({success: false, message: 'Invalid payload'});
        return;
    }

    const cleanFields = Object.fromEntries(
        Object.entries(fields).filter(([, value]) => typeof value === 'string' && value.trim() !== ''),
    );

    if (!cleanFields.email && !cleanFields.phone) {
        res.status(400).json({success: false, message: 'Missing contact field'});
        return;
    }

    try {
        const response = await fetch(WEB3FORMS_URL, {
            method: 'POST',
            headers: {'Content-Type': 'application/json', Accept: 'application/json'},
            body: JSON.stringify({
                access_key: ACCESS_KEY,
                subject,
                from_name: fromName,
                ...(cleanFields.email ? {replyto: cleanFields.email} : {}),
                ...cleanFields,
            }),
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
            res.status(502).json({success: false, message: result?.message || 'Submission failed'});
            return;
        }

        res.status(200).json({success: true});
    } catch (error) {
        res.status(500).json({success: false, message: error?.message || 'Submission failed'});
    }
}
