import importlib.util
import os
from pathlib import Path
import subprocess
import tempfile
import unittest


class DeployTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.base = Path(self.tmp.name)
        self.work = self.base / 'work'
        self.site = self.base / 'site'
        self.state = self.base / 'state'
        self.work.mkdir()
        self.site.mkdir()
        self.state.mkdir()
        subprocess.run(['git', 'init', '-q', str(self.work)], check=True)
        self.run_git('config', 'user.email', 'test@example.invalid')
        self.run_git('config', 'user.name', 'Test')
        (self.work / 'index.html').write_text('<html>https://huxentech1122.vercel.app noindex, nofollow v1</html>')
        (self.work / 'api').mkdir()
        (self.work / 'api' / 'index.php').write_text('safe')
        self.run_git('add', '.')
        self.run_git('commit', '-qm', 'one')
        self.old = self.run_git('rev-parse', 'HEAD').strip()
        (self.site / 'index.html').write_text('<html>https://www.huxentech.com index, follow v1</html>')
        (self.work / 'index.html').write_text('<html>https://huxentech1122.vercel.app noindex, nofollow v2</html>')
        (self.work / 'api' / 'index.php').write_text('must not publish')
        self.run_git('add', '.')
        self.run_git('commit', '-qm', 'two')
        self.new = self.run_git('rev-parse', 'HEAD').strip()
        subprocess.run(['git', 'clone', '--bare', '-q', str(self.work), str(self.state / 'repository.git')], check=True)
        os.environ['HUXEN_SITE_ROOT'] = str(self.site)
        os.environ['HUXEN_DEPLOY_STATE'] = str(self.state)
        spec = importlib.util.spec_from_file_location('github_deploy', Path(__file__).with_name('github_deploy.py'))
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)

    def tearDown(self):
        self.tmp.cleanup()

    def run_git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.work), *args], text=True)

    def test_publish_and_preserve_endpoint(self):
        self.assertEqual(self.module.deploy(self.old, self.new), 1)
        self.assertEqual((self.site / 'index.html').read_text(), '<html>https://www.huxentech.com index, follow v2</html>')
        self.assertFalse((self.site / 'api').exists())
        self.assertTrue(list((self.state / 'backups').glob('*.tar.gz')))
        self.assertEqual((self.state / 'deployed-commit').read_text().strip(), self.new)

    def test_conflict_stops_deployment(self):
        (self.site / 'index.html').write_text('edited directly')
        with self.assertRaisesRegex(RuntimeError, 'differs'):
            self.module.deploy(self.old, self.new)
        self.assertEqual((self.site / 'index.html').read_text(), 'edited directly')
        self.assertFalse((self.state / 'deployed-commit').exists())

    def test_rejects_paths_and_symlinks(self):
        for path in ('../index.html', 'api/index.php', 'assets/evil.php', 'build/index.html'):
            self.assertFalse(self.module.allowed(path))
        (self.site / 'work').symlink_to(self.base, target_is_directory=True)
        with self.assertRaises(RuntimeError):
            self.module.destination('work/index.html')


if __name__ == '__main__':
    unittest.main()
