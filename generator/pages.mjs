// What pages exist, where their markdown lives, and the nav icons.
export const REPO = process.env.NOUR_REPO ?? '../nour';
export const NAV = [
    [
        'Get started',
        [
            ['introduction', 'Introduction'],
            ['installation', 'Installation'],
            ['quick-start', 'Quick start'],
        ],
    ],
    [
        'Guides',
        [
            ['testing', 'Testing'],
            ['git-dependencies', 'Git dependencies'],
            ['toolchains', 'Toolchains'],
            ['editors', 'Editor support'],
        ],
    ],
    [
        'Reference',
        [
            ['manifest', 'Manifest'],
            ['cli', 'CLI'],
            ['incremental-rebuilds', 'Incremental rebuilds'],
        ],
    ],
];
export const FROM_REPO = new Set([
    'testing',
    'git-dependencies',
    'toolchains',
    'editors',
    'incremental-rebuilds',
]);
export const PAGES = NAV.flatMap(([group, items]) =>
    items.map(([slug, label]) => ({ group, slug, label })),
);
export const file = (slug) => `${slug}.html`;

export const ICONS = {
    introduction:
        '<path d="M12 6c-2-1.5-4.5-2-8-2v14c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V4c-3.500 0-6 .5-8 2Zm0 0v14"/>',
    installation: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>',
    'quick-start': '<path d="M13 3 5 13.500h6L11 21l8-10.500h-6Z"/>',
    testing: '<circle cx="12" cy="12" r="8.500"/><path d="m8.500 12 2.500 2.500 4.500-5"/>',
    'git-dependencies':
        '<circle cx="7" cy="6" r="2.500"/><circle cx="7" cy="18" r="2.500"/><circle cx="17" cy="8" r="2.500"/><path d="M7 8.500v7M17 10.500c0 4-5 3.500-9.500 5.500"/>',
    toolchains:
        '<rect x="7" y="7" width="10" height="10" rx="1.500"/><path d="M10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4"/>',
    editors: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5"/>',
    manifest: '<path d="M6 3h8l4 4v14H6Zm8 0v4h4M9 12h6m-6 4h6"/>',
    cli: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
    'incremental-rebuilds':
        '<path d="M19 12a7 7 0 0 1-12 5M5 12a7 7 0 0 1 12-5m0-3v3h-3M7 20v-3h3"/>',
};
