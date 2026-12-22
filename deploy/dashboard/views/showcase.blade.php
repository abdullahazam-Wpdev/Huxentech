@extends('admin.website.layout')
@section('title', 'Showcase projects')
@section('heading', 'Showcase projects')
@section('content')
<style>
.showcase-intro{color:#696961;line-height:1.55;max-width:900px}.showcase-toolbar{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}.showcase-search,.showcase-password{border:1px solid #d7d7d1;border-radius:8px;padding:10px 12px;font:inherit}.showcase-search{min-width:280px}.showcase-row{display:flex;align-items:center;gap:16px;border-top:1px solid #ecece8;padding:15px 0}.showcase-row[hidden]{display:none}.showcase-row img{width:88px;height:60px;object-fit:cover;border-radius:7px;background:#f1f1ef}.showcase-info{flex:1;min-width:0}.showcase-info strong,.showcase-info a,.showcase-info small{display:block}.showcase-info a{color:#9d4815;overflow-wrap:anywhere;margin:4px 0}.showcase-info small{color:#6b6b65}.showcase-row form{display:flex;align-items:center;gap:8px}.showcase-hide{border:1px solid #d65a42;color:#a93623;background:white;padding:10px 14px;border-radius:8px;font-weight:600;cursor:pointer}.showcase-hide:disabled{opacity:.5;cursor:not-allowed}@media(max-width:850px){.showcase-row{flex-wrap:wrap}.showcase-row form{width:100%;padding-left:104px;flex-wrap:wrap}}
</style>
<p class="showcase-intro">Manage projects shown on the English and Chinese work pages. Hiding a project removes its card from both pages and saves a revision of each page. Its case study and original website stay unchanged. <a href="{{ route('admin.website.index', ['section' => 'works']) }}">Edit work pages and case studies →</a></p>
@if(session('success')) <div class="alert alert-success" role="status">{{ session('success') }}</div> @endif
@if($errors->any()) <div class="alert alert-error" role="alert">{{ $errors->first() }}</div> @endif
<div class="card">
 <div class="showcase-toolbar"><div><h2>Live work page projects</h2><p class="showcase-intro" id="showcase-count">{{ count($cards) }} projects</p></div><label>Search <input class="showcase-search" id="showcase-search" type="search" placeholder="Project name or website"></label></div>
 @foreach($cards as $card)
 <div class="showcase-row" data-search="{{ mb_strtolower($card['name'].' '.$card['url']) }}">
  @if(str_starts_with($card['image'], '/'))<img src="https://www.huxentech.com{{ $card['image'] }}" alt="" loading="lazy">@endif
  <div class="showcase-info"><strong>{{ $card['name'] }}</strong><a href="{{ $card['url'] }}" target="_blank" rel="noopener noreferrer">{{ $card['url'] }} ↗</a><small>{{ $card['chinese'] ? 'English and Chinese' : 'Chinese match missing — cannot hide automatically' }}</small></div>
  <form method="post" action="{{ route('admin.website.showcase.hide') }}" onsubmit="return confirm('Hide this project from both work pages?')">@csrf
   <input type="hidden" name="url" value="{{ $card['url'] }}"><input type="hidden" name="enVersion" value="{{ $enVersion }}"><input type="hidden" name="zhVersion" value="{{ $zhVersion }}">
   <input class="showcase-password" type="password" name="password" autocomplete="current-password" placeholder="Your password" aria-label="Your password" required {{ $card['chinese'] ? '' : 'disabled' }}><button class="showcase-hide" {{ $card['chinese'] ? '' : 'disabled' }}>Hide project</button>
  </form>
 </div>
 @endforeach
 <p id="showcase-empty" hidden>No projects match your search.</p>
</div>
<script>(function(){const input=document.getElementById('showcase-search'),rows=Array.from(document.querySelectorAll('.showcase-row')),count=document.getElementById('showcase-count'),empty=document.getElementById('showcase-empty');input.addEventListener('input',function(){const q=input.value.trim().toLowerCase();let n=0;rows.forEach(function(row){row.hidden=!row.dataset.search.includes(q);if(!row.hidden)n++});count.textContent=n+' of '+rows.length+' projects';empty.hidden=n!==0})})();</script>
@endsection
