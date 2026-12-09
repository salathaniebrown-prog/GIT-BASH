def generate_launch_description():
    try:
        from launch import LaunchDescription
        from launch_ros.actions import Node
        return LaunchDescription([Node(package="astra_mesh_node", executable="mesh_learner", output="screen")])
    except ImportError:
        return {"launch": "astra_mesh_node", "mode": "standalone-termux"}
