import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart' show SynchronousFuture;

/// 應用程式本地化
class AppLocalizations {
  final Locale locale;

  AppLocalizations(this.locale);

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static final Map<String, Map<String, String>> _localizedValues = {
    'en': {
      'appTitle': 'B2BC Mobile App',
      'login': 'Login',
      'register': 'Register',
      'email': 'Email',
      'password': 'Password',
      'confirmPassword': 'Confirm Password',
      'name': 'Name',
      'phone': 'Phone',
      'selectRole': 'Select Role',
      'consumer': 'Consumer',
      'leader': 'Group Leader',
      'supplier': 'Supplier',
      'admin': 'Admin',
      'nearbyProducts': 'Nearby Group Purchase Products',
      'searchProducts': 'Search Products',
      'yourLocation': 'Your Location',
      'searchRange': 'Search Range',
      'locationServiceDisabled': 'Location service disabled',
      'locationPermissionDenied': 'Location permission denied',
      'loading': 'Loading...',
      'noProductsFound': 'No products found within 5km',
      'refresh': 'Refresh',
      'loadMore': 'Load More',
      'addToCart': 'Add to Cart',
      'distance': 'Distance',
      'stock': 'Stock',
      'groupLeader': 'Group Leader',
      'inviteLeader': 'Invite Group Leader',
      'searchLeader': 'Search leader name or area',
      'invitationMessage': 'Invitation Message',
      'quickMessage': 'Quick Message',
      'sendInvitation': 'Send Invitation',
      'invitationSent': 'Invitation sent!',
      'invitationInstructions': 'Invitation Instructions',
      'invitationInstruction1':
          '1. Search for the group leader you want to invite',
      'invitationInstruction2': '2. Fill in the invitation message',
      'invitationInstruction3':
          '3. The group leader will receive notification after sending',
      'invitationInstruction4':
          '4. After the group leader accepts, you can purchase their products',
      'invitationInstruction5':
          '5. Check invitation status in invitation history',
      'pleaseEnterMessage': 'Please enter invitation message',
      'unknownDistance': 'Unknown distance',
      'meters': 'meters',
      'kilometers': 'kilometers',
      'all': 'All',
      'freshFood': 'Fresh Food',
      'dailyNecessities': 'Daily Necessities',
      'drinksSnacks': 'Drinks & Snacks',
      'beautyCare': 'Beauty & Care',
      'homeAppliances': 'Home Appliances',
      'invitationHistory': 'Invitation History',
      'noInvitationHistory': 'No invitation history',
      'goInvite': 'Go invite group leader',
      'invitationStatus': 'Invitation Status',
      'pending': 'Pending',
      'accepted': 'Accepted',
      'rejected': 'Rejected',
      'cancelInvitation': 'Cancel Invitation',
      'resendInvitation': 'Resend Invitation',
      'mapView': 'Map View',
      'listView': 'List View',
      'productDetails': 'Product Details',
      'viewDetails': 'View Details',
      'price': 'Price',
      'inventory': 'Inventory',
      'retry': 'Retry',
      'myLocation': 'My Location',
      'search': 'Search',
      'filter': 'Filter',
      'sort': 'Sort',
      'category': 'Category',
      'rating': 'Rating',
      'newest': 'Newest',
      'cheapest': 'Cheapest',
      'closest': 'Closest',
      'apply': 'Apply',
      'reset': 'Reset',
      'noData': 'No Data',
      'error': 'Error',
      'tryAgain': 'Try Again',
      'success': 'Success',
      'failed': 'Failed',
      'confirm': 'Confirm',
      'cancel': 'Cancel',
      'save': 'Save',
      'delete': 'Delete',
      'edit': 'Edit',
      'view': 'View',
      'back': 'Back',
      'next': 'Next',
      'previous': 'Previous',
      'done': 'Done',
      'submit': 'Submit',
      'continue': 'Continue',
    },
    'zh': {
      'appTitle': 'B2BC 移動應用程式',
      'login': '登入',
      'register': '註冊',
      'email': '電子郵件',
      'password': '密碼',
      'confirmPassword': '確認密碼',
      'name': '姓名',
      'phone': '電話',
      'selectRole': '選擇角色',
      'consumer': '消費者',
      'leader': '團購主',
      'supplier': '供應商',
      'admin': '管理員',
      'nearbyProducts': '附近團購商品',
      'searchProducts': '搜尋商品',
      'yourLocation': '您的位置',
      'searchRange': '搜尋範圍',
      'locationServiceDisabled': '位置服務未啟用',
      'locationPermissionDenied': '位置權限未授予',
      'loading': '載入中...',
      'noProductsFound': '附近 5km 內沒有找到商品',
      'refresh': '重新整理',
      'loadMore': '載入更多',
      'addToCart': '加入購物車',
      'distance': '距離',
      'stock': '庫存',
      'groupLeader': '團購主',
      'inviteLeader': '邀請團購主',
      'searchLeader': '搜尋團購主名稱或地區',
      'invitationMessage': '邀請訊息',
      'quickMessage': '快速選擇訊息',
      'sendInvitation': '發送邀請',
      'invitationSent': '邀請已發送！',
      'invitationInstructions': '邀請說明',
      'invitationInstruction1': '1. 搜尋您想邀請的團購主',
      'invitationInstruction2': '2. 填寫邀請訊息',
      'invitationInstruction3': '3. 發送邀請後，團購主會收到通知',
      'invitationInstruction4': '4. 團購主接受邀請後，您就可以購買他們的商品',
      'invitationInstruction5': '5. 您可以在邀請歷史中查看邀請狀態',
      'pleaseEnterMessage': '請填寫邀請訊息',
      'unknownDistance': '未知距離',
      'meters': '公尺',
      'kilometers': '公里',
      'all': '全部',
      'freshFood': '生鮮食品',
      'dailyNecessities': '生活用品',
      'drinksSnacks': '飲料零食',
      'beautyCare': '美妝保養',
      'homeAppliances': '家用電器',
      'invitationHistory': '邀請歷史',
      'noInvitationHistory': '還沒有邀請記錄',
      'goInvite': '去邀請團購主',
      'invitationStatus': '邀請狀態',
      'pending': '待回覆',
      'accepted': '已接受',
      'rejected': '已拒絕',
      'cancelInvitation': '取消邀請',
      'resendInvitation': '重新發送',
      'mapView': '地圖視圖',
      'listView': '列表視圖',
      'productDetails': '商品詳情',
      'viewDetails': '查看詳情',
      'price': '價格',
      'inventory': '庫存',
      'retry': '重新嘗試',
      'myLocation': '我的位置',
      'search': '搜尋',
      'filter': '篩選',
      'sort': '排序',
      'category': '類別',
      'rating': '評分',
      'newest': '最新',
      'cheapest': '最便宜',
      'closest': '最近',
      'apply': '套用',
      'reset': '重置',
      'noData': '沒有資料',
      'error': '錯誤',
      'tryAgain': '再試一次',
      'success': '成功',
      'failed': '失敗',
      'confirm': '確認',
      'cancel': '取消',
      'save': '儲存',
      'delete': '刪除',
      'edit': '編輯',
      'view': '查看',
      'back': '返回',
      'next': '下一步',
      'previous': '上一步',
      'done': '完成',
      'submit': '提交',
      'continue': '繼續',
    },
  };

  String get appTitle => _localizedValues[locale.languageCode]!['appTitle']!;
  String get login => _localizedValues[locale.languageCode]!['login']!;
  String get register => _localizedValues[locale.languageCode]!['register']!;
  String get email => _localizedValues[locale.languageCode]!['email']!;
  String get password => _localizedValues[locale.languageCode]!['password']!;
  String get confirmPassword =>
      _localizedValues[locale.languageCode]!['confirmPassword']!;
  String get name => _localizedValues[locale.languageCode]!['name']!;
  String get phone => _localizedValues[locale.languageCode]!['phone']!;
  String get selectRole =>
      _localizedValues[locale.languageCode]!['selectRole']!;
  String get consumer => _localizedValues[locale.languageCode]!['consumer']!;
  String get leader => _localizedValues[locale.languageCode]!['leader']!;
  String get supplier => _localizedValues[locale.languageCode]!['supplier']!;
  String get admin => _localizedValues[locale.languageCode]!['admin']!;
  String get nearbyProducts =>
      _localizedValues[locale.languageCode]!['nearbyProducts']!;
  String get searchProducts =>
      _localizedValues[locale.languageCode]!['searchProducts']!;
  String get yourLocation =>
      _localizedValues[locale.languageCode]!['yourLocation']!;
  String get searchRange =>
      _localizedValues[locale.languageCode]!['searchRange']!;
  String get locationServiceDisabled =>
      _localizedValues[locale.languageCode]!['locationServiceDisabled']!;
  String get locationPermissionDenied =>
      _localizedValues[locale.languageCode]!['locationPermissionDenied']!;
  String get loading => _localizedValues[locale.languageCode]!['loading']!;
  String get noProductsFound =>
      _localizedValues[locale.languageCode]!['noProductsFound']!;
  String get refresh => _localizedValues[locale.languageCode]!['refresh']!;
  String get loadMore => _localizedValues[locale.languageCode]!['loadMore']!;
  String get addToCart => _localizedValues[locale.languageCode]!['addToCart']!;
  String get distance => _localizedValues[locale.languageCode]!['distance']!;
  String get stock => _localizedValues[locale.languageCode]!['stock']!;
  String get groupLeader =>
      _localizedValues[locale.languageCode]!['groupLeader']!;
  String get inviteLeader =>
      _localizedValues[locale.languageCode]!['inviteLeader']!;
  String get searchLeader =>
      _localizedValues[locale.languageCode]!['searchLeader']!;
  String get invitationMessage =>
      _localizedValues[locale.languageCode]!['invitationMessage']!;
  String get quickMessage =>
      _localizedValues[locale.languageCode]!['quickMessage']!;
  String get sendInvitation =>
      _localizedValues[locale.languageCode]!['sendInvitation']!;
  String get invitationSent =>
      _localizedValues[locale.languageCode]!['invitationSent']!;
  String get invitationInstructions =>
      _localizedValues[locale.languageCode]!['invitationInstructions']!;
  String get invitationInstruction1 =>
      _localizedValues[locale.languageCode]!['invitationInstruction1']!;
  String get invitationInstruction2 =>
      _localizedValues[locale.languageCode]!['invitationInstruction2']!;
  String get invitationInstruction3 =>
      _localizedValues[locale.languageCode]!['invitationInstruction3']!;
  String get invitationInstruction4 =>
      _localizedValues[locale.languageCode]!['invitationInstruction4']!;
  String get invitationInstruction5 =>
      _localizedValues[locale.languageCode]!['invitationInstruction5']!;
  String get pleaseEnterMessage =>
      _localizedValues[locale.languageCode]!['pleaseEnterMessage']!;
  String get unknownDistance =>
      _localizedValues[locale.languageCode]!['unknownDistance']!;
  String get meters => _localizedValues[locale.languageCode]!['meters']!;
  String get kilometers =>
      _localizedValues[locale.languageCode]!['kilometers']!;
  String get all => _localizedValues[locale.languageCode]!['all']!;
  String get freshFood => _localizedValues[locale.languageCode]!['freshFood']!;
  String get dailyNecessities =>
      _localizedValues[locale.languageCode]!['dailyNecessities']!;
  String get drinksSnacks =>
      _localizedValues[locale.languageCode]!['drinksSnacks']!;
  String get beautyCare =>
      _localizedValues[locale.languageCode]!['beautyCare']!;
  String get homeAppliances =>
      _localizedValues[locale.languageCode]!['homeAppliances']!;
  String get invitationHistory =>
      _localizedValues[locale.languageCode]!['invitationHistory']!;
  String get noInvitationHistory =>
      _localizedValues[locale.languageCode]!['noInvitationHistory']!;
  String get goInvite => _localizedValues[locale.languageCode]!['goInvite']!;
  String get invitationStatus =>
      _localizedValues[locale.languageCode]!['invitationStatus']!;
  String get pending => _localizedValues[locale.languageCode]!['pending']!;
  String get accepted => _localizedValues[locale.languageCode]!['accepted']!;
  String get rejected => _localizedValues[locale.languageCode]!['rejected']!;
  String get cancelInvitation =>
      _localizedValues[locale.languageCode]!['cancelInvitation']!;
  String get resendInvitation =>
      _localizedValues[locale.languageCode]!['resendInvitation']!;
  String get mapView => _localizedValues[locale.languageCode]!['mapView']!;
  String get listView => _localizedValues[locale.languageCode]!['listView']!;
  String get productDetails =>
      _localizedValues[locale.languageCode]!['productDetails']!;
  String get viewDetails =>
      _localizedValues[locale.languageCode]!['viewDetails']!;
  String get price => _localizedValues[locale.languageCode]!['price']!;
  String get inventory => _localizedValues[locale.languageCode]!['inventory']!;
  String get retry => _localizedValues[locale.languageCode]!['retry']!;
  String get myLocation =>
      _localizedValues[locale.languageCode]!['myLocation']!;
  String get search => _localizedValues[locale.languageCode]!['search']!;
  String get filter => _localizedValues[locale.languageCode]!['filter']!;
  String get sort => _localizedValues[locale.languageCode]!['sort']!;
  String get category => _localizedValues[locale.languageCode]!['category']!;
  String get rating => _localizedValues[locale.languageCode]!['rating']!;
  String get newest => _localizedValues[locale.languageCode]!['newest']!;
  String get cheapest => _localizedValues[locale.languageCode]!['cheapest']!;
  String get closest => _localizedValues[locale.languageCode]!['closest']!;
  String get apply => _localizedValues[locale.languageCode]!['apply']!;
  String get reset => _localizedValues[locale.languageCode]!['reset']!;
  String get noData => _localizedValues[locale.languageCode]!['noData']!;
  String get error => _localizedValues[locale.languageCode]!['error']!;
  String get tryAgain => _localizedValues[locale.languageCode]!['tryAgain']!;
  String get success => _localizedValues[locale.languageCode]!['success']!;
  String get failed => _localizedValues[locale.languageCode]!['failed']!;
  String get confirm => _localizedValues[locale.languageCode]!['confirm']!;
  String get cancel => _localizedValues[locale.languageCode]!['cancel']!;
  String get save => _localizedValues[locale.languageCode]!['save']!;
  String get delete => _localizedValues[locale.languageCode]!['delete']!;
  String get edit => _localizedValues[locale.languageCode]!['edit']!;
  String get view => _localizedValues[locale.languageCode]!['view']!;
  String get back => _localizedValues[locale.languageCode]!['back']!;
  String get next => _localizedValues[locale.languageCode]!['next']!;
  String get previous => _localizedValues[locale.languageCode]!['previous']!;
  String get done => _localizedValues[locale.languageCode]!['done']!;
  String get submit => _localizedValues[locale.languageCode]!['submit']!;
  String get continueText =>
      _localizedValues[locale.languageCode]!['continue']!;
}

/// 本地化代理
class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    return ['en', 'zh'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(AppLocalizations(locale));
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}
