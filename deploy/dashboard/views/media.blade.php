@extends('admin.layout')
@section('title', 'Media library')
@section('heading', 'Media library')
@section('content')
@include('admin.website.mobile')
<style>
.site-media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1rem}.site-media-item{border:1px solid #e2e8f0;border-radius:.5rem;padding:.75rem;min-width:0}.site-media-item img{width:100%;height:130px;object-fit:contain;background:#f1f5f9;border-radius:.25rem}.site-media-item input{width:100%;margin-top:.5rem;padding:.45rem;border:1px solid #cbd5e1;border-radius:.25rem;font-size:.8rem}.site-media-copy{color:#475569;line-height:1.5}.site-media-form{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;margin:1rem 0}.site-media-form button{background:#5144b4;color:white;border:0;border-radius:.35rem;padding:.65rem 1rem;cursor:pointer}.site-media-note{padding:.75rem;background:#ecfdf5;color:#166534;border-radius:.35rem}.site-media-error{padding:.75rem;background:#fef2f2;color:#991b1b;border-radius:.35rem}@media(max-width:500px){.site-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.site-media-item img{height:100px}}
</style>
<section class="card">
    <p><a href="{{ route('admin.website.overview') }}">← Website overview</a></p>
    <h2>Upload an image</h2>
    <p class="site-media-copy">Choose a JPEG, PNG or WebP image up to 2.5 MB. Images are saved as WebP for faster loading.</p>
    @if (session('success')) <p class="site-media-note" role="status">{{ session('success') }}</p> @endif
    @if ($errors->any()) <div class="site-media-error" role="alert">{{ $errors->first() }}</div> @endif
    <form class="site-media-form" method="post" action="{{ route('admin.website.media.upload') }}" enctype="multipart/form-data">
        @csrf
        <label for="site-image">Image file</label><input id="site-image" type="file" name="image" accept="image/jpeg,image/png,image/webp" required>
        <button type="submit">Upload image</button>
    </form>
</section>
<section class="card">
    <h2>Images</h2>
    <p class="site-media-copy">Select and copy an image path to use it when editing page source. Showing up to 200 recent images.</p>
    @if (count($images))
        <div class="site-media-grid">@foreach ($images as $image)
            <div class="site-media-item"><img src="https://www.huxentech.com{{ $image }}" alt="Website media" loading="lazy"><label>Image path<input type="text" readonly value="{{ $image }}" onclick="this.select()" onfocus="this.select()"></label></div>
        @endforeach</div>
    @else <p class="site-media-copy">No images found yet.</p> @endif
</section>
@endsection
