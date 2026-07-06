import { exec } from 'child_process';

export function formatDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function buildCommand(gitCommands: string): string {
	const dateStr = formatDate(new Date());

	return gitCommands
		.replace(/\{提交日期\}/g, dateStr)
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0)
		.join(' && ');
}

export function executeGitCommands(gitCommands: string, vaultPath: string): Promise<string> {
	const command = buildCommand(gitCommands);

	return new Promise<string>((resolve, reject) => {
		exec(
			command,
			{
				cwd: vaultPath,
				timeout: 30000,
			},
			(error, stdout, stderr) => {
				if (error) {
					if (error.killed) {
						reject(new Error('Git 命令执行超时（30秒）'));
					} else {
						reject(new Error(stderr || error.message));
					}
					return;
				}
				resolve('Git 执行成功:\n' + gitCommands);
			}
		);
	});
}
