// ============================================================================
// MCB — Modern Conflict Brasil | Ponte RCON -> Aviso In-Game (Pop-up + Chat)
// ============================================================================
// COMO INSTALAR NO ARMA REFORGER WORKBENCH:
// 1. Copie este arquivo para a pasta "Scripts/Game/" do seu mod no Workbench
//    (ex.: MCB_INDEPENDENT 2.0/Scripts/Game/MCB_RconAnnounceCommand.c).
// 2. Compile/Salve no Workbench e publique a atualização do mod no Workshop.
// 3. Com o RCON ativo no config.json ("address": "0.0.0.0"), os avisos enviados
//    pelo Dashboard MCB aparecerão imediatamente in-game para Todos, UK ou RUS!
// ============================================================================

class MCB_AnnounceServerCommand : ScrServerCommand
{
	override string GetKeyword()
	{
		return "mcb_announce";
	}

	override bool IsServerSide()
	{
		return true;
	}

	override int RequiredRCONPermission()
	{
		return ERCONPermissions.ADMIN;
	}

	override int RequiredChatPermission()
	{
		return EPlayerRole.ADMINISTRATOR;
	}

	override ref ScrServerCmdResult OnChatServerExecution(array<string> argv, int playerId)
	{
		return ExecuteBroadcast(argv);
	}

	override ref ScrServerCmdResult OnRCONExecution(array<string> argv)
	{
		return ExecuteBroadcast(argv);
	}

	protected ref ScrServerCmdResult ExecuteBroadcast(array<string> argv)
	{
		if (!argv || argv.Count() < 2)
			return ScrServerCmdResult("Uso: mcb_announce <ALL|UK|RUS>|<BOTH|POPUP|CHAT>|<mensagem>", EServerCmdResultType.PARAMETERS);

		// Reconstrói o payload completo após o comando
		string raw = "";
		for (int i = 1; i < argv.Count(); i++)
		{
			if (i > 1) raw += " ";
			raw += argv[i];
		}

		array<string> parts = {};
		raw.Split("|", parts, false);

		string target = "ALL";
		string mode = "BOTH";
		string message = raw;

		if (parts.Count() >= 3)
		{
			target = parts[0];
			mode = parts[1];
			message = parts[2];
			for (int j = 3; j < parts.Count(); j++)
				message += " | " + parts[j];
		}

		target.ToUpper();
		mode.ToUpper();

		SCR_BaseGameMode gameMode = SCR_BaseGameMode.Cast(GetGame().GetGameMode());
		if (!gameMode)
			return ScrServerCmdResult("GameMode indisponivel no momento.", EServerCmdResultType.ERR);

		gameMode.MCB_BroadcastAdminNotice(target, mode, message);

		Print(string.Format("[MCB Dashboard RCON] Aviso enviado | Alvo: %1 | Modo: %2 | Msg: %3", target, mode, message), LogLevel.NORMAL);
		return ScrServerCmdResult(string.Format("Aviso entregue (%1 / %2).", target, mode), EServerCmdResultType.OK);
	}
}

//------------------------------------------------------------------------------------------------
// Replicação Server -> Todos os Clientes Conectados (Pop-up + Chat)
//------------------------------------------------------------------------------------------------
modded class SCR_BaseGameMode
{
	void MCB_BroadcastAdminNotice(string target, string mode, string message)
	{
		if (!Replication.IsServer())
			return;

		Rpc(RpcDo_MCB_ReceiveAdminNotice, target, mode, message);

		// Caso o servidor também tenha cliente local (Workbench Listen Server)
		if (!System.IsConsoleApp())
			RpcDo_MCB_ReceiveAdminNotice(target, mode, message);
	}

	[RplRpc(RplChannel.Reliable, RplRcver.Broadcast)]
	protected void RpcDo_MCB_ReceiveAdminNotice(string target, string mode, string message)
	{
		if (!MCB_MatchesTargetFaction(target))
			return;

		string title = "AVISO DO COMANDO MCB";
		if (target == "UK")
			title = "COMANDO MCB — EQUIPE UK";
		else if (target == "RUS")
			title = "COMANDO MCB — EQUIPE RUS";

		// 1. Pop-up / Notificação na tela
		if (mode == "POPUP" || mode == "BOTH")
		{
			SCR_PopUpNotification popup = SCR_PopUpNotification.GetInstance();
			if (popup)
				popup.PopupMsg(title, duration: 10.0, text2: message);
		}

		// 2. Mensagem no Chat Global do HUD local
		if (mode == "CHAT" || mode == "BOTH")
		{
			SCR_ChatPanelManager chatMgr = SCR_ChatPanelManager.GetInstance();
			if (chatMgr)
				chatMgr.ShowMessage(string.Format("[%1] %2", title, message));
		}
	}

	protected bool MCB_MatchesTargetFaction(string target)
	{
		if (target == "ALL" || target.IsEmpty())
			return true;

		PlayerController pc = GetGame().GetPlayerController();
		if (!pc)
			return true;

		SCR_FactionManager fm = SCR_FactionManager.Cast(GetGame().GetFactionManager());
		if (!fm)
			return true;

		Faction fac = fm.GetPlayerFaction(pc.GetPlayerId());
		if (!fac)
			return false;

		string key = fac.GetFactionKey();
		key.ToUpper();

		if (target == "UK")
			return (key == "US" || key == "UK" || key == "UA" || key == "AFU" || key == "NATO");

		if (target == "RUS")
			return (key == "USSR" || key == "RUS" || key == "RU" || key.Contains("AFRF"));

		return true;
	}
}
