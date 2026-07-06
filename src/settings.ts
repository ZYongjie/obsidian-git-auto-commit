import { PluginSettingTab, Setting } from 'obsidian';
import type GitAutoPlugin from './main';

export interface GitAutoSettings {
	gitCommands: string;
	autoCommitInterval: number;
	dailyCommitTime: string;
	enableStartupGit: boolean;
	startupGitCommands: string;
}

export const DEFAULT_SETTINGS: GitAutoSettings = {
	gitCommands: [
		'git add --all',
		'git commit -m "自动提交{提交日期}"',
		'git push',
	].join('\n'),
	autoCommitInterval: 0,
	dailyCommitTime: '',
	enableStartupGit: false,
	startupGitCommands: 'git pull',
};

export class GitAutoSettingTab extends PluginSettingTab {
	plugin: GitAutoPlugin;

	constructor(plugin: GitAutoPlugin) {
		super(plugin.app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'Git 自动提交设置' });

		new Setting(containerEl)
			.setName('Git 命令')
			.setDesc('每行一条命令，将按顺序依次执行。支持占位符 {提交日期}，执行时替换为当前日期（YYYY-MM-DD）')
			.addTextArea((text) => {
				text
					.setPlaceholder(
						'git add --all\ngit commit -m "自动提交{提交日期}"\ngit push'
					)
					.setValue(this.plugin.settings.gitCommands)
					.onChange(async (value) => {
						this.plugin.settings.gitCommands = value;
						await this.plugin.saveSettings();
					});
				text.inputEl.rows = 6;
				text.inputEl.style.width = '100%';
			});

		new Setting(containerEl)
			.setName('自动提交间隔（分钟）')
			.setDesc('每 N 分钟自动执行一次 Git 命令。设为 0 则禁用间隔模式')
			.addText((text) => {
				text
					.setPlaceholder('30')
					.setValue(String(this.plugin.settings.autoCommitInterval))
					.onChange(async (value) => {
						const num = parseInt(value, 10);
						this.plugin.settings.autoCommitInterval =
							isNaN(num) || num < 0 ? 0 : num;
						await this.plugin.saveSettings();
						this.plugin.startSchedulers();
					});
				text.inputEl.type = 'number';
				text.inputEl.min = '0';
				text.inputEl.style.width = '80px';
			});

		new Setting(containerEl)
			.setName('每日定时提交')
			.setDesc('每日指定时间自动执行一次 Git 命令，格式 HH:mm（如 20:00）。留空则禁用')
			.addText((text) => {
				text
					.setPlaceholder('20:00')
					.setValue(this.plugin.settings.dailyCommitTime)
					.onChange(async (value) => {
						this.plugin.settings.dailyCommitTime = value;
						await this.plugin.saveSettings();
						this.plugin.startSchedulers();
					});
				text.inputEl.style.width = '80px';
			});

		containerEl.createEl('h3', { text: '启动时执行' });

		new Setting(containerEl)
			.setName('启用启动时执行')
			.setDesc('开启后，Obsidian 启动时自动执行下方配置的 Git 命令')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.enableStartupGit)
					.onChange(async (value) => {
						this.plugin.settings.enableStartupGit = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('启动时执行的 Git 命令')
			.setDesc('每行一条命令，将按顺序依次执行。支持占位符 {提交日期}，执行时替换为当前日期（YYYY-MM-DD）')
			.addTextArea((text) => {
				text
					.setPlaceholder('git pull')
					.setValue(this.plugin.settings.startupGitCommands)
					.onChange(async (value) => {
						this.plugin.settings.startupGitCommands = value;
						await this.plugin.saveSettings();
					});
				text.inputEl.rows = 3;
				text.inputEl.style.width = '100%';
			});

		new Setting(containerEl).addButton((button) => {
			button
				.setButtonText('测试执行启动命令')
				.setCta()
				.onClick(() => {
					this.plugin.executeStartupGit();
				});
		});

		containerEl.createEl('h3', { text: '测试' });
		containerEl.createEl('p', {
			text: '保存设置后点击下方按钮，使用当前配置立即执行一次 Git 命令。',
		});

		new Setting(containerEl).addButton((button) => {
			button
				.setButtonText('测试执行')
				.setCta()
				.onClick(() => {
					this.plugin.executeGit();
				});
		});
	}
}
