<?php

declare(strict_types=1);

use App\Models\User;
use HuxenTech\Dashboard\PublisherClient;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();
Schema::create('clients', function (Blueprint $table) {
    $table->id(); $table->string('name'); $table->string('email'); $table->string('status'); $table->text('notes'); $table->timestamps();
});
DB::table('clients')->insert([
    ['name' => 'Test inquiry', 'email' => 'inquiry@example.invalid', 'status' => 'lead', 'notes' => 'Test [Source: contact_form]', 'created_at' => now(), 'updated_at' => now()],
    ['name' => 'Other client', 'email' => 'other@example.invalid', 'status' => 'lead', 'notes' => 'Other source', 'created_at' => now(), 'updated_at' => now()],
]);
require_once app_path('Support/HuxenDashboard/PublisherClient.php');
$client = new PublisherClient($argv[1]);
$app->instance(PublisherClient::class, $client);

$call = function (string $method, string $url, array $data = []) use ($kernel) {
    $request = Request::create($url, $method, $data);
    $response = $kernel->handle($request);
    $kernel->terminate($request, $response);
    return $response;
};

$guest = $call('GET', '/admin/website');
if ($guest->getStatusCode() !== 302) {
    throw new RuntimeException('Guests must be redirected to login.');
}
$editor = new User();
$editor->id = 2;
$editor->role = 'Editor';
$editor->is_admin = false;
Auth::guard()->setUser($editor);
if ($call('GET', '/admin/website')->getStatusCode() !== 403) {
    throw new RuntimeException('Editor role must not access publishing.');
}
if ($call('GET', '/admin/website/media')->getStatusCode() !== 403) {
    throw new RuntimeException('Editor role must not access the media library.');
}
if ($call('POST', '/admin/website/publish', [])->getStatusCode() !== 403) {
    throw new RuntimeException('Editor role must not publish.');
}
$admin = new User();
$admin->id = 1;
$admin->role = 'Admin';
$admin->is_admin = true;
$admin->password = Hash::make('test-password');
Auth::guard()->setUser($admin);
$list = $call('GET', '/admin/website');
$edit = $call('GET', '/admin/website/edit?path=index.html');
if ($list->getStatusCode() !== 200 || $edit->getStatusCode() !== 200) {
    throw new RuntimeException('Admin page list or editor did not render.');
}
if ($call('GET', '/admin/website/media')->getStatusCode() !== 200) {
    throw new RuntimeException('Admin media library did not render.');
}
$image = imagecreatetruecolor(8, 8);
ob_start(); imagepng($image); $imageBytes = ob_get_clean(); imagedestroy($image);
$imagePath = tempnam(sys_get_temp_dir(), 'huxen-image-');
file_put_contents($imagePath, $imageBytes);
$file = new \Illuminate\Http\UploadedFile($imagePath, 'test.png', 'image/png', null, true);
$request = Request::create('/admin/website/media', 'POST', [], [], ['image' => $file]);
$response = $kernel->handle($request); $kernel->terminate($request, $response);
$images = $client->request(['action' => 'media_list']);
if ($response->getStatusCode() !== 302 || count($images) !== 1 || ! preg_match('~^/media/dashboard/[a-f0-9]{64}\.webp$~', $images[0])) {
    throw new RuntimeException('Admin image upload failed.');
}
try {
    $client->request(['action' => 'media_upload', 'image' => base64_encode('<svg onload="alert(1)"></svg>')]);
    throw new RuntimeException('Invalid image upload was accepted.');
} catch (RuntimeException $error) {
    if (! str_contains($error->getMessage(), 'valid JPEG')) { throw $error; }
}
unlink($imagePath);
$showcase = $call('GET', '/admin/website/showcase');
if ($showcase->getStatusCode() !== 200 || ! str_contains($showcase->getContent(), 'Example project')) {
    throw new RuntimeException('Showcase manager did not render the live project.');
}
$cards = $client->request(['action' => 'showcase']);
$form = ['url' => 'https://example.com/', 'enVersion' => $cards['enVersion'], 'zhVersion' => $cards['zhVersion'], 'password' => 'wrong-password'];
$call('POST', '/admin/website/showcase/hide', $form);
if (count($client->request(['action' => 'showcase'])['cards']) !== 1) {
    throw new RuntimeException('Wrong password removed a showcase project.');
}
$form['password'] = 'test-password';
$call('POST', '/admin/website/showcase/hide', $form);
if (count($client->request(['action' => 'showcase'])['cards']) !== 0) {
    throw new RuntimeException('Correct password failed to hide the showcase project.');
}
$worksList = $call('GET', '/admin/website?section=works');
$servicesList = $call('GET', '/admin/website?section=services');
if ($worksList->getStatusCode() !== 200 || ! str_contains($worksList->getContent(), 'Live works') || ! str_contains($worksList->getContent(), '/work/') || str_contains($worksList->getContent(), '/services/</strong>')) {
    throw new RuntimeException('Live works filter did not select work pages.');
}
if ($servicesList->getStatusCode() !== 200 || ! str_contains($servicesList->getContent(), 'Live services') || ! str_contains($servicesList->getContent(), '/services/') || str_contains($servicesList->getContent(), '/work/</strong>')) {
    throw new RuntimeException('Live services filter did not select service pages.');
}
$overview = $call('GET', '/admin/website/overview');
if ($overview->getStatusCode() !== 200 || ! str_contains($overview->getContent(), 'inquiry@example.invalid') || str_contains($overview->getContent(), 'other@example.invalid') || ! str_contains($overview->getContent(), 'Published pages') || ! str_contains($overview->getContent(), 'Chinese pages')) {
    throw new RuntimeException('Inquiry overview did not filter the CRM records correctly.');
}
if (getenv('HUXEN_TEST_RENDER')) {
    file_put_contents(getenv('HUXEN_TEST_RENDER'), $edit->getContent());
    file_put_contents(getenv('HUXEN_TEST_RENDER') . '.pages.html', $list->getContent());
    file_put_contents(getenv('HUXEN_TEST_RENDER') . '.overview.html', $overview->getContent());
}
$before = $client->request(['action' => 'read', 'path' => 'index.html']);
$response = $call('POST', '/admin/website/publish', ['path' => 'index.html', 'version' => $before['version'], 'mode' => 'text', 'fields' => ['0' => 'Changed <script>']]);
if ($response->getStatusCode() !== 302 || ! str_contains($client->request(['action' => 'read', 'path' => 'index.html'])['html'], 'Changed &lt;script&gt;')) {
    throw new RuntimeException('Admin text publication failed.');
}
$current = $client->request(['action' => 'read', 'path' => 'index.html']);
$response = $call('POST', '/admin/website/publish', ['path' => 'index.html', 'version' => $current['version'], 'mode' => 'seo', 'seo' => ['title' => 'Updated title', 'description' => 'Updated description', 'schema' => ['{"@type":"Thing"}']]]);
$seoPage = $client->request(['action' => 'read', 'path' => 'index.html']);
if ($response->getStatusCode() !== 302 || ! str_contains($seoPage['html'], '<title>Updated title</title>') || ! str_contains($seoPage['html'], 'Updated description') || ! str_contains($seoPage['html'], 'Changed &lt;script&gt;')) {
    throw new RuntimeException('SEO publication failed or changed page content.');
}
$current = $seoPage;
$call('POST', '/admin/website/publish', ['path' => 'index.html', 'version' => $before['version'], 'mode' => 'text', 'fields' => ['0' => 'Stale change']]);
if ($client->request(['action' => 'read', 'path' => 'index.html'])['html'] !== $current['html']) {
    throw new RuntimeException('Stale edit unexpectedly changed the page.');
}
$call('POST', '/admin/website/publish', ['path' => 'index.html', 'version' => $current['version'], 'mode' => 'source', 'html' => $before['html'], 'password' => 'wrong']);
if ($client->request(['action' => 'read', 'path' => 'index.html'])['html'] !== $current['html']) {
    throw new RuntimeException('Source publication bypassed password confirmation.');
}
$history = $client->request(['action' => 'history', 'path' => 'index.html']);
$revision = end($history);
$response = $call('POST', '/admin/website/restore', ['path' => 'index.html', 'version' => $current['version'], 'revision' => $revision]);
if ($response->getStatusCode() !== 302 || $client->request(['action' => 'read', 'path' => 'index.html'])['html'] !== $before['html']) {
    throw new RuntimeException('Admin restore did not recover the original page.');
}
echo "Laravel access and publication checks passed\n";
