import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; leaving cached data unchanged. Render will use clearly labeled sample data if no cache exists.');
  process.exit(0);
}
const api = async (query, variables) => {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {Authorization: `Bearer ${token}`, 'Content-Type':'application/json', 'User-Agent':'profile-cards'},
    body: JSON.stringify({query, variables}),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`GitHub GraphQL HTTP ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map(e => e.message).join('; '));
  return result.data;
};
const end = new Date();
const start = new Date(end); start.setUTCDate(start.getUTCDate()-364); start.setUTCHours(0,0,0,0);
const data = await api(`query($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) { followers { totalCount }
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } }
    }
  }
}`, {login:config.username,from:start.toISOString(),to:end.toISOString()});
if (!data.user) throw new Error('GitHub user not found');
const cc = data.user.contributionsCollection;
let cursor = null, repos = 0, stars = 0; const languages = {};
do {
  const page = await api(`query($login:String!, $cursor:String) {user(login:$login) {
    repositories(first:100, after:$cursor, ownerAffiliations:OWNER, privacy:PUBLIC) {
      nodes { name isFork stargazerCount languages(first:100, orderBy:{field:SIZE,direction:DESC}) { edges {size node {name color}} pageInfo {hasNextPage} } }
      pageInfo {hasNextPage endCursor}
    }
  }}`,{login:config.username,cursor});
  const connection = page.user.repositories;
  for (const repo of connection.nodes) {
    repos++; stars += repo.stargazerCount;
    if (repo.isFork) continue;
    if (repo.languages.pageInfo.hasNextPage) throw new Error('Language pagination required for '+repo.name);
    for (const {size,node} of repo.languages.edges) {
      const item = languages[node.name] ??= {name:node.name,color:node.color,bytes:0};
      item.bytes += size;
    }
  }
  cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
} while(cursor);
const out = {
  username: config.username, sample: false,
  counts: {commits:cc.totalCommitContributions, prs:cc.totalPullRequestContributions, issues:cc.totalIssueContributions, stars,repos,followers:data.user.followers.totalCount},
  calendar:cc.contributionCalendar,
  languages:Object.values(languages).sort((a,b)=>b.bytes-a.bytes)
};
const dir = new URL('./data/',import.meta.url);
await mkdir(dir,{recursive:true});
await writeFile(new URL('github.json.tmp',dir),JSON.stringify(out,null,2)+'\n');
await rename(new URL('github.json.tmp',dir),new URL('github.json',dir));
console.log('Fetched GitHub data for '+config.username);
