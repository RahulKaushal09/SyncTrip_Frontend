import { MetadataRoute } from 'next'

const PRIVATE_PATHS = [
    '/create/',
    '/hostedTrips',
    '/notifications',
    '/chats',
    '/user/',
    '/userTrip/',
    '/userTrips/',
    '/trips/',
    '/api/',
    '/checkout',
    // Per-user share targets. The club / club-event / mega-event
    // share pages ARE public and indexable; these two are not.
    '/share/user/',
    '/share/chat/',
]

// A crawler named here reads only its own rule, not the "*" one, so each needs the private paths too.
const AI_CRAWLERS = [
    'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
    'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended',
]

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: '*',
                allow: ['/', '/blogs/', '/explore/', '/about', '/location/', '/city/', '/share/', '/how-it-works'],
                disallow: PRIVATE_PATHS,
            },
            { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS },
        ],
        sitemap: 'https://synctrip.in/sitemap.xml',
    }
}
