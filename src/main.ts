import { FileSystemAdapter, Notice, Plugin } from 'obsidian';
import { executeGitCommands } from './git-executor';
import {
	DEFAULT_SETTINGS,
	GitAutoSettings,
	GitAutoSettingTab,
} from './settings';

export default class GitAutoPlugin extends Plugin {
	settings: GitAutoSettings = DEFAULT_SETTINGS;
	_isExecuting: boolean = false;
	_lastDailyTriggerDate: string = '';
	_schedulerIds: number[] = [];

	async onload(): Promise<void> {
		await this.loadSettings();

		this.addRibbonIcon('git-branch', '执行 Git 自动提交', () => {
			void this.executeGit();
		});

		this.addCommand({
			id: 'git-auto-commit',
			name: '执行 Git 自动提交',
			callback: () => {
				void this.executeGit();
			},
		});

		this.addSettingTab(new GitAutoSettingTab(this));

		this.startSchedulers();

		// 启动时执行 Git 命令
		if (this.settings.enableStartupGit && this.settings.startupGitCommands.trim()) {
			void this.executeStartupGit();
		}
	}

	async loadSettings(): Promise<void> {
		const data = await this.loadData() as Partial<GitAutoSettings> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, data ?? {});
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	getVaultPath(): string {
		const adapter = this.app.vault.adapter;
		if (adapter instanceof FileSystemAdapter) {
			return adapter.getBasePath();
		}
		return '';
	}

	async executeGit(): Promise<void> {
		await this.executeGitWithCommands(this.settings.gitCommands);
	}

	async executeStartupGit(): Promise<void> {
		await this.executeGitWithCommands(this.settings.startupGitCommands);
	}

	async executeGitWithCommands(commands: string): Promise<void> {
		if (!commands.trim()) {
			return;
		}

		if (this._isExecuting) {
			new Notice('上次命令正在执行中，请稍后再试');
			return;
		}

		const vaultPath = this.getVaultPath();
		if (!vaultPath) {
			new Notice('无法获取 vault 路径，请确保在桌面端使用');
			return;
		}

		this._isExecuting = true;

		try {
			const result = await executeGitCommands(commands, vaultPath);
			new Notice(result);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : '未知错误';
			new Notice(`Git 执行失败: ${message}`);
		} finally {
			this._isExecuting = false;
		}
	}

	startSchedulers(): void {
		// 清除已有定时器
		for (const id of this._schedulerIds) {
			window.clearInterval(id);
		}
		this._schedulerIds = [];

		// 间隔模式
		if (this.settings.autoCommitInterval > 0) {
			const intervalMs = this.settings.autoCommitInterval * 60 * 1000;
			const id = this.registerInterval(
				window.setInterval(() => {
					void this.executeGit();
				}, intervalMs)
			);
			this._schedulerIds.push(id);
		}

		// 每日定点模式：每 30 秒检查一次
		if (this.settings.dailyCommitTime) {
			const id = this.registerInterval(
				window.setInterval(() => {
					const now = new Date();
					const hours = String(now.getHours()).padStart(2, '0');
					const minutes = String(now.getMinutes()).padStart(2, '0');
					const currentTime = `${hours}:${minutes}`;
					const todayStr = now.toISOString().slice(0, 10);

					if (
						currentTime === this.settings.dailyCommitTime &&
						this._lastDailyTriggerDate !== todayStr
					) {
						this._lastDailyTriggerDate = todayStr;
						void this.executeGit();
					}
				}, 30000)
			);
			this._schedulerIds.push(id);
		}
	}

	onunload(): void {
		// registerInterval 会自动清理定时器
	}
}
