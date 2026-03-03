import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:b2bc_mobile_app/core/providers/auth_provider.dart';
import 'package:b2bc_mobile_app/core/providers/role_provider.dart';
import 'package:b2bc_mobile_app/core/localization/app_localizations.dart';
import 'router.dart';

class App extends ConsumerWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final roleState = ref.watch(roleProvider);

    final router = createRouter(
      isAuthenticated: authState.isAuthenticated,
      userRole: roleState.selectedRole,
    );

    return MaterialApp.router(
      routerConfig: router,
      title: 'B2BC Mobile App',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      debugShowCheckedModeBanner: false,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: const [
        Locale('en', 'US'), // 英文
        Locale('zh', 'TW'), // 繁體中文
      ],
      locale: const Locale('zh', 'TW'), // 預設使用繁體中文
    );
  }
}
