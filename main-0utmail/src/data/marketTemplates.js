export const MARKET_TEMPLATES = [
    {
        id: 'welcome-series',
        name: 'Welcome Series Auto-Responder',
        description: 'Send a personalized welcome email to new subscribers automatically when they are added to a group.',
        image: 'https://images.unsplash.com/photo-1557200134-90327ee9fafa?q=80&w=2070&auto=format&fit=crop',
        logo: 'https://cdn-icons-png.flaticon.com/512/3062/3062634.png',
        category: 'Automation',
        author: 'Antigravity Team',
        nodes: ['Credentials', 'Subject', 'HTML Content', 'Audience Template', 'Dispatcher'],
        workflowData: {
            nodes: [
                { id: 'auth-1', type: 'auth', position: { x: 50, y: 300 }, data: { label: 'Credentials', apiKey: '', googleToken: '' } },
                { id: 'sub-1', type: 'subject', position: { x: 300, y: 150 }, data: { label: 'Subject', value: 'Welcome to the family, {Name}!' } },
                { id: 'body-1', type: 'htmlBody', position: { x: 300, y: 270 }, data: { label: 'HTML Message', value: '<h1>Hi {Name}!</h1><p>Thanks for joining our workspace.</p>' } },
                { id: 'aud-1', type: 'audienceTemplate', position: { x: 580, y: 400 }, data: { label: 'New Subscribers', groupName: 'Welcome Group' } },
                { id: 'send-1', type: 'sendAction', position: { x: 820, y: 280 }, data: { label: 'Welcome Dispatcher', sendMode: 'separate' } },
            ],
            edges: [
                { id: 'e1', source: 'auth-1', target: 'send-1', type: 'smoothstep', animated: true },
                { id: 'e2', source: 'sub-1', target: 'send-1', type: 'smoothstep' },
                { id: 'e3', source: 'body-1', target: 'send-1', type: 'smoothstep' },
                { id: 'e4', source: 'aud-1', target: 'send-1', type: 'smoothstep', animated: true },
            ]
        }
    },
    {
        id: 'newsletter-pro',
        name: 'Newsletter Pro Blast',
        description: 'A professional newsletter template with HTML support and audience grouping for mass delivery.',
        image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?q=80&w=2070&auto=format&fit=crop',
        logo: 'https://cdn-icons-png.flaticon.com/512/281/281769.png',
        category: 'Newsletter',
        author: 'Ahmed B.',
        nodes: ['Credentials', 'Subject', 'HTML Body', 'Manual List', 'Audit Group', 'Dispatcher'],
        workflowData: {
            nodes: [
                { id: 'auth-1', type: 'auth', position: { x: 50, y: 300 }, data: { label: 'Credentials', apiKey: '', googleToken: '' } },
                { id: 'sub-1', type: 'subject', position: { x: 300, y: 150 }, data: { label: 'Newsletter #1', value: 'Monthly Update' } },
                { id: 'body-1', type: 'htmlBody', position: { x: 300, y: 240 }, data: { label: 'Pro Design', value: '<h1>Update</h1>' } },
                { id: 'aud-manual', type: 'audienceManual', position: { x: 250, y: 380 }, data: { label: 'Test Batch', value: 'test@example.com' } },
                { id: 'group-1', type: 'audienceGroup', position: { x: 530, y: 440 }, data: { label: 'All Subscribers' } },
                { id: 'send-1', type: 'sendAction', position: { x: 800, y: 280 }, data: { label: 'Primary Dispatcher', sendMode: 'separate' } },
            ],
            edges: [
                { id: 'e1', source: 'auth-1', target: 'send-1', type: 'smoothstep' },
                { id: 'e2', source: 'sub-1', target: 'send-1', type: 'smoothstep' },
                { id: 'e3', source: 'body-1', target: 'send-1', type: 'smoothstep' },
                { id: 'e4', source: 'aud-manual', target: 'group-1', type: 'smoothstep' },
                { id: 'e6', source: 'group-1', target: 'send-1', type: 'smoothstep' },
            ]
        }
    },
    {
        id: 'crm-sync',
        name: 'CRM Data Sync & Alert',
        description: 'Sync contacts from your external tool and trigger an alert email if criteria are met.',
        image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
        logo: 'https://cdn-icons-png.flaticon.com/512/3208/3208726.png',
        category: 'B2B',
        author: 'Vercel Team',
        nodes: ['Auth', 'Subject', 'Text Body', 'Audience Group', 'Dispatcher'],
        workflowData: {
            nodes: [
                { id: 'auth-1', type: 'auth', position: { x: 100, y: 200 }, data: { label: 'API Keys' } },
                { id: 'aud-1', type: 'audienceGroup', position: { x: 350, y: 300 }, data: { label: 'CRM Leads' } },
                { id: 'send-1', type: 'sendAction', position: { x: 600, y: 200 }, data: { label: 'Sync Alert' } }
            ],
            edges: [
                { id: 'e1', source: 'auth-1', target: 'send-1' },
                { id: 'e2', source: 'aud-1', target: 'send-1' }
            ]
        }
    }
];
