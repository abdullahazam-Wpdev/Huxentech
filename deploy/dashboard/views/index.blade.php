@extends('admin.website.layout')
@section('title', $section === 'works' ? 'Works' : ($section === 'services' ? 'Services' : 'Website pages'))
@section('heading', $section === 'works' ? 'Live works' : ($section === 'services' ? 'Live services' : 'Website pages'))
@section('content')
<style>
.site-section-note{background:#fff6ed;border:1px solid #f4d5ba;color:#713b17;border-radius:10px;padding:14px 16px;margin-bottom:16px;line-height:1.5}.site-section-note a{color:#9d4815;font-weight:700}.site-pages{max-width:1200px}.site-pages-head{display:flex;align-items:start;justify-content:space-between;gap:1.5rem;margin:0 0 1.5rem}.site-pages-head p,.site-pages-muted{color:#475569;line-height:1.55;margin:.4rem 0 0}.site-pages-head a,.site-pages-actions a{color:#14558a;font-weight:600;text-decoration:none}.site-pages-head a:hover,.site-pages-actions a:hover{text-decoration:underline}.site-pages-tools{display:flex;align-items:end;gap:1rem;flex-wrap:wrap;padding-bottom:1.3rem;border-bottom:1px solid #e2e8f0}.site-pages-control{display:grid;gap:.4rem;font-size:.85rem;font-weight:600;color:#334155}.site-pages-control.search{flex:1;min-width:15rem}.site-pages-control input,.site-pages-control select{width:100%;padding:.7rem .8rem;border:1px solid #cbd5e1;border-radius:.4rem;background:white;font:inherit;font-weight:400;color:#0f172a}.site-pages-control input:focus-visible,.site-pages-control select:focus-visible{outline:2px solid #0284c7;outline-offset:2px}.site-page{display:flex;gap:1rem;align-items:center;justify-content:space-between;padding:1rem 0;border-bottom:1px solid #e2e8f0}.site-page[hidden]{display:none}.site-page:last-child{border:0}.site-page small{display:block;color:#64748b;margin-top:.3rem}.site-pages-actions{display:flex;gap:1.5rem;white-space:nowrap;font-size:.9rem}.site-pages-count{color:#475569;font-size:.85rem;margin:1rem 0 .25rem}.site-pages-empty{padding:2rem 0;color:#475569}@media(max-width:600px){.site-pages-head,.site-page{align-items:flex-start;flex-direction:column}.site-pages-actions{gap:1rem}}
</style>
<div class="site-pages">
    <div class="site-pages-head"><div><a href="{{ route('admin.website.overview') }}">← Website overview</a><p>@if ($section === 'works') Browse live showcase and case study pages. Edit their text, SEO or source; each publication saves a previous version. @elseif ($section === 'services') Browse live service pages in English and Chinese. Edit their text, SEO or source; each publication saves a previous version. @else Find a page, then update its text, SEO or source. Each publication saves a previous version. @endif</p></div><a href="{{ route('admin.website.media') }}">Open media library →</a></div>
    @if ($section === 'works' || $section === 'services')
    <div class="site-section-note">{{ $section === 'works' ? 'Manage individual projects from Showcase projects in the sidebar.' : 'These are the pages currently served on the website.' }} The older {{ $section }} records are separate and do not publish to the live site. <a href="{{ $section === 'works' ? route('admin.works.index') : route('admin.services.index') }}">Open older records →</a></div>
    @endif
    <div class="card">
        <div class="site-pages-tools">
            <label class="site-pages-control search" for="site-page-search">Search pages<input id="site-page-search" type="search" placeholder="Search a page or URL"></label>
            <label class="site-pages-control" for="site-page-language">Language<select id="site-page-language"><option value="all">All languages</option><option value="en">English</option><option value="zh">Chinese</option></select></label>
        </div>
        <p class="site-pages-count" id="site-pages-count" aria-live="polite">{{ count($pages) }} pages</p>
        <div id="site-pages-list">
            @foreach ($pages as $path)
                @php($isChinese = str_starts_with($path, 'zh/'))
                @php($url = str_replace('index.html', '', $path))
                <div class="site-page" data-language="{{ $isChinese ? 'zh' : 'en' }}" data-search="{{ strtolower($path) }} {{ $isChinese ? 'chinese 中文' : 'english' }}">
                    <div><strong>/{{ $url }}</strong><small>{{ $isChinese ? 'Chinese' : 'English' }}</small></div>
                    <div class="site-pages-actions"><a href="https://www.huxentech.com/{{ $url }}" target="_blank" rel="noopener noreferrer" aria-label="View /{{ $url }} on the live website">View live ↗</a><a href="{{ route('admin.website.edit', ['path' => $path]) }}" aria-label="Edit /{{ $url }}">Edit page →</a></div>
                </div>
            @endforeach
        </div>
        <p id="site-pages-empty" class="site-pages-empty" hidden>No pages match these filters. Try another search or language.</p>
    </div>
</div>
<script>
(function(){const search=document.getElementById('site-page-search'),language=document.getElementById('site-page-language'),rows=Array.from(document.querySelectorAll('.site-page')),count=document.getElementById('site-pages-count'),empty=document.getElementById('site-pages-empty');function filter(){const q=search.value.trim().toLowerCase(),lang=language.value;let shown=0;rows.forEach(row=>{const match=row.dataset.search.includes(q)&&(lang==='all'||row.dataset.language===lang);row.hidden=!match;if(match)shown++});count.textContent=shown+' of '+rows.length+' pages';empty.hidden=shown!==0}search.addEventListener('input',filter);language.addEventListener('change',filter)})();
</script>
@endsection
