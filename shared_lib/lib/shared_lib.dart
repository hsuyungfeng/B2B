library shared_lib;

// Export models
export 'models/base_product.dart';
export 'models/b2b_product.dart';
export 'models/b2c_product.dart';
export 'models/price_tier.dart';
export 'models/base_order.dart'; // Contains B2BOrder, B2COrder, GenericOrder
export 'models/auth_state.dart';

// Export services
export 'services/pb_service_simple.dart';
export 'services/auth_service.dart';

// Export widgets
export 'widgets/price_tier_progress_bar.dart';
export 'widgets/countdown_timer.dart';
export 'widgets/product_card.dart';
export 'widgets/order_status_badge.dart';
export 'widgets/loading_shimmer.dart';
export 'widgets/empty_state.dart';

// Export utils
export 'utils/price_calculator.dart';
export 'utils/validators.dart';
export 'utils/date_formatter.dart';
export 'utils/distance_calculator.dart';
