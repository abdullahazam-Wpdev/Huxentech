<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use HuxenTech\Dashboard\PageText;
use HuxenTech\Dashboard\PageSeo;
use HuxenTech\Dashboard\PublisherClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use RuntimeException;

require_once app_path('Support/HuxenDashboard/PageText.php');
require_once app_path('Support/HuxenDashboard/PageSeo.php');
require_once app_path('Support/HuxenDashboard/PublisherClient.php');

final class WebsiteController extends Controller
{
    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        abort_unless($user && ($user->is_admin || $user->role === 'Admin'), 403);
    }

    public function index(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $pages = $publisher->request(['action' => 'list']);
        $section = $request->query('section', 'all');
        if (! in_array($section, ['all', 'works', 'services'], true)) {
            $section = 'all';
        }
        if ($section !== 'all') {
            $prefix = $section === 'works' ? 'work/' : 'services/';
            $pages = array_values(array_filter($pages, function ($path) use ($prefix) {
                return str_starts_with($path, $prefix) || str_starts_with($path, 'zh/' . $prefix);
            }));
        }
        return view('admin.website.index', compact('pages', 'section'));
    }

    public function showcase(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        return view('admin.website.showcase', $publisher->request(['action' => 'showcase']));
    }

    public function hideShowcase(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate(['url' => 'required|url|max:2048', 'enVersion' => 'required|string|size:64', 'zhVersion' => 'required|string|size:64', 'password' => 'required|string|max:1024']);
        if (! Hash::check($data['password'], $request->user()->password)) {
            return back()->withErrors(['password' => 'Your password was incorrect.']);
        }
        try {
            $publisher->request(['action' => 'showcase_remove', 'url' => $data['url'], 'enVersion' => $data['enVersion'], 'zhVersion' => $data['zhVersion']]);
            Log::notice('Showcase project hidden', ['user_id' => $request->user()->getAuthIdentifier(), 'url' => $data['url']]);
            return redirect()->route('admin.website.showcase')->with('success', 'Project hidden from both work pages. Previous page versions were saved.');
        } catch (RuntimeException $error) {
            return back()->withErrors(['showcase' => $error->getMessage()]);
        }
    }

    public function overview(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $query = Client::query()->where('notes', 'like', '%[Source: contact_form]%');
        $total = (clone $query)->count();
        $recent = (clone $query)->latest()->limit(8)->get(['id', 'name', 'email', 'status', 'created_at']);
        $start = now()->startOfDay()->subDays(13);
        $days = [];
        for ($i = 0; $i < 14; $i++) {
            $day = $start->copy()->addDays($i);
            $days[$day->format('Y-m-d')] = 0;
        }
        foreach ((clone $query)->where('created_at', '>=', $start)->get(['created_at']) as $inquiry) {
            $day = $inquiry->created_at?->format('Y-m-d');
            if (isset($days[$day])) {
                $days[$day]++;
            }
        }
        $pages = $publisher->request(['action' => 'list']);
        $chinesePages = count(array_filter($pages, fn ($path) => str_starts_with($path, 'zh/')));
        return view('admin.website.overview', compact('total', 'recent', 'days', 'pages', 'chinesePages'));
    }

    public function media(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        return view('admin.website.media', ['images' => $publisher->request(['action' => 'media_list'])]);
    }

    public function upload(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate(['image' => 'required|image|mimes:jpeg,png,webp|max:2441']);
        try {
            $bytes = file_get_contents($data['image']->getRealPath());
            if ($bytes === false) {
                throw new RuntimeException('The image could not be read.');
            }
            $path = $publisher->request(['action' => 'media_upload', 'image' => base64_encode($bytes)]);
            Log::notice('Website image uploaded', ['user_id' => $request->user()->getAuthIdentifier(), 'path' => $path]);
            return redirect()->route('admin.website.media')->with('success', 'Image uploaded. Copy its path below to use it on a page.');
        } catch (RuntimeException $error) {
            return back()->withErrors(['image' => $error->getMessage()]);
        }
    }

    public function edit(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate(['path' => 'required|string|max:300']);
        $page = $publisher->request(['action' => 'read', 'path' => $data['path']]);
        $history = $publisher->request(['action' => 'history', 'path' => $data['path']]);
        return view('admin.website.edit', ['path' => $data['path'], 'page' => $page, 'fields' => PageText::fields($page['html']), 'seo' => PageSeo::read($page['html']), 'history' => $history]);
    }

    public function update(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'path' => 'required|string|max:300',
            'version' => 'required|string|size:64',
            'mode' => 'required|in:text,seo,source',
            'html' => 'nullable|string|max:3000000',
            'fields' => 'nullable|array|max:2000',
            'fields.*' => 'nullable|string|max:30000',
            'password' => 'nullable|string|max:1024',
            'seo' => 'nullable|array',
            'seo.title' => 'nullable|string|max:4000',
            'seo.description' => 'nullable|string|max:4000',
            'seo.robots' => 'nullable|string|max:4000',
            'seo.canonical' => 'nullable|string|max:4000',
            'seo.og_title' => 'nullable|string|max:4000',
            'seo.og_description' => 'nullable|string|max:4000',
            'seo.og_image' => 'nullable|string|max:4000',
            'seo.schema' => 'nullable|array|max:20',
            'seo.schema.*' => 'nullable|string|max:50000',
        ]);
        try {
            $current = $publisher->request(['action' => 'read', 'path' => $data['path']]);
            if (! hash_equals($current['version'], $data['version'])) {
                throw new RuntimeException('This page changed since it was opened. Copy your edits and reload the page.');
            }
            if ($data['mode'] === 'source' && ! Hash::check($data['password'] ?? '', $request->user()->password)) {
                throw new RuntimeException('Confirm your password to publish source code.');
            }
            $fields = array_map(fn ($value) => $value ?? '', $data['fields'] ?? []);
            $html = match ($data['mode']) {
                'source' => $data['html'] ?? '',
                'seo' => PageSeo::apply($current['html'], $data['seo'] ?? []),
                default => PageText::apply($current['html'], $fields),
            };
            if ($html === $current['html']) {
                return redirect()->route('admin.website.edit', ['path' => $data['path']])->with('success', 'No changes to publish.');
            }
            $revision = $publisher->request(['action' => 'publish', 'path' => $data['path'], 'version' => $data['version'], 'html' => $html]);
            Log::notice('Website page published', ['user_id' => $request->user()->getAuthIdentifier(), 'page' => $data['path'], 'revision' => $revision]);
            return redirect()->route('admin.website.edit', ['path' => $data['path']])->with('success', 'Page published. Previous version saved as ' . $revision . '.');
        } catch (RuntimeException $error) {
            return back()->withInput($request->except('password'))->withErrors(['publish' => $error->getMessage()]);
        }
    }

    public function restore(Request $request, PublisherClient $publisher)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate(['path' => 'required|string|max:300', 'version' => 'required|string|size:64', 'revision' => 'required|string|max:45']);
        try {
            $previous = $publisher->request(['action' => 'restore'] + $data);
            Log::notice('Website page revision restored', ['user_id' => $request->user()->getAuthIdentifier(), 'page' => $data['path'], 'revision' => $data['revision'], 'previous_revision' => $previous]);
            return redirect()->route('admin.website.edit', ['path' => $data['path']])->with('success', 'Revision restored. The version it replaced was also backed up.');
        } catch (RuntimeException $error) {
            return back()->withErrors(['restore' => $error->getMessage()]);
        }
    }
}
