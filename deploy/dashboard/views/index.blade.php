@extends('admin.layout')
@section('title', 'Website pages')
@section('heading', 'Website pages')
@section('content')
@include('admin.website.mobile')
<style>
.site-pages-intro{color:#475569;max-width:70ch;line-height:1.55}.site-pages-search{display:block;width:100%;max-width:36rem;padding:.8rem 1rem;border:1px solid #cbd5e1;border-radius:.5rem;font:inherit;margin:1.2rem 0}.site-page{display:flex;gap:1rem;align-items:center;justify-content:space-between;padding:1rem 0;border-bottom:1px solid #e2e8f0}.site-page:last-child{border:0}.site-page small{display:block;color:#64748b;margin-top:.25rem}.site-page a{color:#174ea6;font-weight:600}.site-pages-count{color:#64748b;font-size:.85rem}@media(max-width:600px){.site-page{align-items:flex-start;flex-direction:column}}
</style>
<div class="card">
    <p><a href="{{ route('admin.website.overview') }}">← Website overview</a></p>
    <h2>Manage published pages</h2>
    <p class="site-pages-intro">Choose a page to edit its visible text or, for administrators, its HTML and SEO. Every publication saves the previous version.</p>
    <label for="site-page-search">Find a page</label>
    <input class="site-pages-search" id="site-page-search" type="search" placeholder="Search by URL or language">
    <p class="site-pages-count">{{ count($pages) }} pages</p>
    <div id="site-pages-list">
        @foreach ($pages as $path)
            <div class="site-page" data-search="{{ strtolower($path) }} {{ str_starts_with($path, 'zh/') ? 'chinese 中文' : 'english' }}">
                <div><strong>/{{ $path === 'index.html' ? '' : str_replace('index.html', '', $path) }}</strong><small>{{ str_starts_with($path, 'zh/') ? 'Chinese' : 'English' }}</small></div>
                <a href="{{ route('admin.website.edit', ['path' => $path]) }}">Edit page</a>
            </div>
        @endforeach
    </div>
</div>
<script>
document.getElementById('site-page-search').addEventListener('input',function(){const q=this.value.trim().toLowerCase();document.querySelectorAll('.site-page').forEach(row=>row.hidden=!row.dataset.search.includes(q));});
</script>
@endsection
