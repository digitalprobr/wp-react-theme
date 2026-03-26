<?php
/**
 * _shell.php  —  shared HTML shell
 *
 * Every WordPress template file (single.php, page.php, etc.) includes this
 * instead of duplicating boilerplate. It outputs:
 *   <html> → <head> → <body> → #wp-react-root → wp_footer()
 *
 * React mounts onto #wp-react-root and takes over all rendering.
 *
 * Usage inside any template file:
 *   <?php require get_template_directory() . '/_shell.php'; ?>
 */
defined('ABSPATH') || exit;
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="<?php echo esc_url(rest_url()); ?>" crossorigin>
  <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

  <div id="wp-react-root"></div>

<?php wp_footer(); ?>
</body>
</html>
